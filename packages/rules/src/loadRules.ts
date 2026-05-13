import { readFile } from "node:fs/promises";
import YAML from "yaml";
import { minimatch } from "minimatch";
import type { BoundaryRules, Layer, LayerRule } from "../../core/src/index.js";
import { toPosixPath } from "../../core/src/index.js";

type RawLayerConfig = { paths?: unknown; can_import?: unknown };
type RawRules = { layers?: Record<string, RawLayerConfig> };

const VALID_LAYERS = new Set<Layer>([
  "ui",
  "usecase",
  "domain",
  "adapter",
  "infra",
  "shared",
  "unknown",
]);

export async function loadRules(path: string): Promise<BoundaryRules> {
  const content = await readFile(path, "utf8");
  const raw = YAML.parse(content);
  if (raw === null || raw === undefined || typeof raw !== "object") {
    throw new Error(`Invalid rules file: ${path}\nExpected a YAML object with a 'layers' key.`);
  }
  return parseRules(raw as RawRules, path);
}

export function parseRules(raw: RawRules, filePath = "<inline>"): BoundaryRules {
  if (!raw.layers || typeof raw.layers !== "object" || Array.isArray(raw.layers)) {
    throw new Error(
      `Invalid rules schema in ${filePath}: 'layers' must be a non-null object mapping layer names to their config.`,
    );
  }

  const layerEntries = Object.entries(raw.layers);
  if (layerEntries.length === 0) {
    throw new Error(`Invalid rules schema in ${filePath}: 'layers' must have at least one entry.`);
  }

  const layers: LayerRule[] = layerEntries.map(([layerName, config]) => {
    if (
      config === null ||
      config === undefined ||
      typeof config !== "object" ||
      Array.isArray(config)
    ) {
      throw new Error(
        `Invalid rule for layer '${layerName}' in ${filePath}: config must be a non-null object.`,
      );
    }

    if (!VALID_LAYERS.has(layerName as Layer) || layerName === "unknown") {
      throw new Error(
        `Invalid layer name in ${filePath}: '${layerName}'. Must be one of: ${[...VALID_LAYERS]
          .filter((l) => l !== "unknown")
          .join(", ")}.`,
      );
    }

    const paths = validatePaths(config.paths, layerName, filePath);
    const canImport = validateCanImport(config.can_import, layerName, filePath);

    return { layer: layerName as Layer, paths, canImport };
  });

  return { layers };
}

function validatePaths(paths: unknown, layerName: string, filePath: string): string[] {
  if (paths === undefined || paths === null) {
    throw new Error(
      `Invalid rule for layer '${layerName}' in ${filePath}: 'paths' must be a non-empty array of strings.`,
    );
  }
  if (!Array.isArray(paths)) {
    throw new Error(
      `Invalid rule for layer '${layerName}' in ${filePath}: 'paths' must be an array, got ${typeof paths}.`,
    );
  }
  if (paths.length === 0) {
    throw new Error(
      `Invalid rule for layer '${layerName}' in ${filePath}: 'paths' must have at least one entry.`,
    );
  }
  for (const p of paths) {
    if (typeof p !== "string") {
      throw new Error(
        `Invalid rule for layer '${layerName}' in ${filePath}: 'paths' must contain only strings, got ${typeof p}.`,
      );
    }
  }
  return paths as string[];
}

function validateCanImport(canImport: unknown, layerName: string, filePath: string): Layer[] {
  if (canImport === undefined || canImport === null) {
    return [];
  }
  if (!Array.isArray(canImport)) {
    throw new Error(
      `Invalid rule for layer '${layerName}' in ${filePath}: 'can_import' must be an array, got ${typeof canImport}.`,
    );
  }
  return canImport.map((candidate, i) => {
    if (typeof candidate !== "string") {
      throw new Error(
        `Invalid rule for layer '${layerName}' in ${filePath}: 'can_import[${i}]' must be a string.`,
      );
    }
    if (!VALID_LAYERS.has(candidate as Layer) || candidate === "unknown") {
      throw new Error(
        `Invalid can_import value in layer '${layerName}' in ${filePath}: '${candidate}'. Must be one of: ${[
          ...VALID_LAYERS,
        ]
          .filter((l) => l !== "unknown")
          .join(", ")}.`,
      );
    }
    return candidate as Layer;
  });
}

export function classifyLayer(filePath: string, rules: BoundaryRules): Layer {
  const normalized = toPosixPath(filePath);

  for (const rule of rules.layers) {
    if (rule.paths.some((pattern) => minimatch(normalized, pattern, { dot: true }))) {
      return rule.layer;
    }
  }

  return "unknown";
}
