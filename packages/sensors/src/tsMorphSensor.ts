import { Project, SyntaxKind, type Node } from "ts-morph";
import { extname } from "node:path";
import type { ResponsibilityTag } from "../../core/src/index.js";

const project = new Project({ useInMemoryFileSystem: true });

function tempSourceFileName(filePath: string): string {
  const ext = extname(filePath);
  if (ext === ".ts" || ext === ".tsx" || ext === ".js" || ext === ".jsx") {
    return `__temp__${ext}`;
  }
  return "__temp__.ts";
}

export function inferTagsFromTsMorph(filePath: string, content: string): ResponsibilityTag[] {
  const sourceFile = project.createSourceFile(tempSourceFileName(filePath), content, {
    overwrite: true,
  });
  const tags = new Set<ResponsibilityTag>();

  try {
    let hasJsx = false;

    sourceFile.forEachDescendant((node) => {
      checkJsx(node, tags, () => (hasJsx = true));
      checkStatePatterns(node, tags);
      checkTransportPatterns(node, tags);
      checkPersistencePatterns(node, tags);
      checkValidationPatterns(node, tags);
      checkMappingPatterns(node, tags);
      checkRoutingPatterns(node, tags);
      checkInfraPatterns(node, tags);
      checkNotificationPatterns(node, tags);
    });

    if (
      filePath.endsWith(".test.ts") ||
      filePath.endsWith(".test.tsx") ||
      filePath.includes("/__tests__/")
    ) {
      tags.add("test");
    }
    if (filePath.endsWith(".tsx") || hasJsx) {
      tags.add("ui");
    }

    if (/className=|\.css["']|tailwind|style=/.test(content)) {
      tags.add("style");
    }
    if (/toast|notification|MessageBar|alert\(/i.test(content)) {
      tags.add("notification");
    }
    if (/D1Database|wrangler|Cloudflare|process\.env|import\.meta\.env/.test(content)) {
      tags.add("infra");
    }

    return [...tags].sort();
  } finally {
    project.removeSourceFile(sourceFile);
  }
}

function checkJsx(node: Node, tags: Set<ResponsibilityTag>, mark: () => void): void {
  if (
    node.getKind() === SyntaxKind.JsxElement ||
    node.getKind() === SyntaxKind.JsxSelfClosingElement ||
    node.getKind() === SyntaxKind.JsxFragment
  ) {
    mark();
    tags.add("ui");
  }
}

function checkStatePatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (
    name === "useState" ||
    name === "useReducer" ||
    name === "useEffect" ||
    name === "useMemo" ||
    name === "useCallback" ||
    name === "useRef" ||
    name === "useContext" ||
    name === "createContext"
  ) {
    tags.add("state");
  }
}

function checkTransportPatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (name === "fetch" || name.endsWith(".get") || name.endsWith(".post") || name === "axios") {
    tags.add("transport");
  }
}

function checkPersistencePatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (
    name.includes("localStorage") ||
    name.includes("sessionStorage") ||
    name.includes("indexedDB")
  ) {
    tags.add("persistence");
  }
}

function checkValidationPatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (name === "z.object" || name.includes("schema.parse") || name.includes("schema.safeParse")) {
    tags.add("validation");
  }
}

function checkMappingPatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (name === "toViewModel" || name === "fromDto" || name === "toDto" || name.endsWith(".map")) {
    tags.add("mapping");
  }
}

function checkRoutingPatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (name === "useNavigate" || name === "useParams" || name === "createBrowserRouter") {
    tags.add("routing");
  }
}

function checkInfraPatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (name.includes("D1Database") || name.includes("wrangler")) {
    tags.add("infra");
  }
}

function checkNotificationPatterns(node: Node, tags: Set<ResponsibilityTag>): void {
  if (!node.isKind(SyntaxKind.CallExpression)) return;
  const call = node.asKindOrThrow(SyntaxKind.CallExpression);
  const name = call.getExpression().getText();
  if (
    name === "toast" ||
    name.startsWith("toast.") ||
    name === "notify" ||
    name.startsWith("notify.") ||
    name === "console.warn" ||
    name === "console.error"
  ) {
    tags.add("notification");
  }
}
