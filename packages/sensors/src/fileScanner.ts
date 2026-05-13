import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative, dirname, normalize } from "node:path";
import type {
  BoundaryRules,
  DependencyEdge,
  FileNode,
  ResponsibilityTag,
  ScanModel,
} from "../../core/src/index.js";
import { toPosixPath } from "../../core/src/index.js";
import { classifyLayer } from "../../rules/src/index.js";
import { inferTagsFromTsMorph } from "./tsMorphSensor.js";

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);
const IGNORED_DIRS = new Set([
  "node_modules",
  ".git",
  "dist",
  "coverage",
  "reports",
  ".next",
  ".turbo",
]);

export async function scanFiles(targetRoot: string, rules: BoundaryRules): Promise<ScanModel> {
  const absoluteRoot = normalize(targetRoot);
  const files = await collectSourceFiles(absoluteRoot);
  const filePathSet = new Set(files.map((file) => file.relativePath));
  const nodes: FileNode[] = [];
  const edges: DependencyEdge[] = [];

  for (const file of files) {
    const content = await readFile(file.absolutePath, "utf8");
    const imports = extractImports(content);
    const outgoingEdges = imports
      .map((specifier) => resolveImport(file.relativePath, specifier, filePathSet))
      .filter((resolved): resolved is string => resolved !== null)
      .map((to): DependencyEdge => ({ from: file.relativePath, to, kind: "static-import" }));

    edges.push(...outgoingEdges);

    nodes.push({
      path: file.relativePath,
      layer: classifyLayer(file.relativePath, rules),
      loc: countLoc(content),
      outgoingImports: outgoingEdges.length,
      incomingDependents: 0,
      tags: resolveTags(file.relativePath, content),
    });
  }

  const incomingCounts = new Map<string, number>();
  for (const edge of edges) {
    incomingCounts.set(edge.to, (incomingCounts.get(edge.to) ?? 0) + 1);
  }

  const filesWithIncoming = nodes.map((node) => ({
    ...node,
    incomingDependents: incomingCounts.get(node.path) ?? 0,
  }));

  return { targetRoot: absoluteRoot, files: filesWithIncoming, edges };
}

async function collectSourceFiles(
  root: string,
): Promise<Array<{ absolutePath: string; relativePath: string }>> {
  const found: Array<{ absolutePath: string; relativePath: string }> = [];

  async function walk(current: string): Promise<void> {
    const entries = await readdir(current, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.isDirectory()) {
        if (!IGNORED_DIRS.has(entry.name)) {
          await walk(join(current, entry.name));
        }
        continue;
      }

      if (!entry.isFile()) {
        continue;
      }

      if (!SOURCE_EXTENSIONS.has(extname(entry.name))) {
        continue;
      }

      const absolutePath = join(current, entry.name);
      const info = await stat(absolutePath);
      if (!info.isFile()) {
        continue;
      }

      found.push({
        absolutePath,
        relativePath: toPosixPath(relative(root, absolutePath)),
      });
    }
  }

  await walk(root);
  return found.sort((a, b) => a.relativePath.localeCompare(b.relativePath));
}

function extractImports(content: string): string[] {
  const specifiers: string[] = [];
  const patterns = [
    /import\s+(?:type\s+)?(?:[^"']+\s+from\s+)?["']([^"']+)["']/g,
    /export\s+(?:type\s+)?[^"']+\s+from\s+["']([^"']+)["']/g,
    /import\(\s*["']([^"']+)["']\s*\)/g,
  ];

  for (const pattern of patterns) {
    let match: RegExpExecArray | null;
    while ((match = pattern.exec(content)) !== null) {
      if (match[1]) {
        specifiers.push(match[1]);
      }
    }
  }

  return specifiers;
}

function resolveImport(
  fromPath: string,
  specifier: string,
  filePathSet: Set<string>,
): string | null {
  if (!specifier.startsWith(".")) {
    return null;
  }

  const base = toPosixPath(normalize(join(dirname(fromPath), specifier)));
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    `${base}.jsx`,
    `${base}/index.ts`,
    `${base}/index.tsx`,
    `${base}/index.js`,
    `${base}/index.jsx`,
  ];

  return candidates.find((candidate) => filePathSet.has(candidate)) ?? null;
}

function countLoc(content: string): number {
  return content
    .split(/\r?\n/)
    .filter((line) => line.trim().length > 0 && !line.trim().startsWith("//")).length;
}

function resolveTags(filePath: string, content: string): ResponsibilityTag[] {
  try {
    return mergeTags(
      inferTagsFromTsMorph(filePath, content),
      detectSupplementaryStringTags(content),
    );
  } catch {
    return detectResponsibilityTags(filePath, content);
  }
}

function mergeTags(...tagGroups: ResponsibilityTag[][]): ResponsibilityTag[] {
  return [...new Set(tagGroups.flat())].sort();
}

function detectSupplementaryStringTags(content: string): ResponsibilityTag[] {
  const tags = new Set<ResponsibilityTag>();

  if (/caches\.|navigator\.storage|CacheStorage/.test(content)) {
    tags.add("persistence");
  }
  if (/ky\.|ofetch|\$fetch/.test(content)) {
    tags.add("transport");
  }
  if (/\.cache\.|\bcache\.(set|get|delete|has)\b/.test(content)) {
    tags.add("persistence");
  }

  return [...tags];
}

function detectResponsibilityTags(path: string, content: string): ResponsibilityTag[] {
  const tags = new Set<ResponsibilityTag>();

  if (path.endsWith(".test.ts") || path.endsWith(".test.tsx") || path.includes("/__tests__/")) {
    tags.add("test");
  }
  if (path.endsWith(".tsx") || (content.includes("<") && /\breturn\s*\(/.test(content))) {
    tags.add("ui");
  }
  if (/react-router|useNavigate|useParams|createBrowserRouter|IonRouterOutlet/.test(content)) {
    tags.add("routing");
  }
  if (/useState|useReducer|useEffect|useMemo|useCallback/.test(content)) {
    tags.add("state");
  }
  if (/fetch\(|axios|ky\.|\.get\(|\.post\(/.test(content)) {
    tags.add("transport");
  }
  if (/localStorage|sessionStorage|indexedDB|caches\.|navigator\.storage/.test(content)) {
    tags.add("persistence");
  }
  if (/z\.object|zod|schema|parse\(|safeParse/.test(content)) {
    tags.add("validation");
  }
  if (/map\(|toViewModel|fromDto|toDto|mapper|serialize|deserialize/.test(content)) {
    tags.add("mapping");
  }
  if (/toast|notification|MessageBar|alert\(/i.test(content)) {
    tags.add("notification");
  }
  if (/className=|\.css["']|tailwind|style=/.test(content)) {
    tags.add("style");
  }
  if (/D1Database|wrangler|Cloudflare|process\.env|import\.meta\.env/.test(content)) {
    tags.add("infra");
  }

  return [...tags].sort();
}
