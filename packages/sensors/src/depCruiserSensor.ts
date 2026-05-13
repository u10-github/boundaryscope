import type { DependencyEdge, ScanModel } from "../../core/src/index.js";
import type { BoundaryRules } from "../../core/src/index.js";
import { classifyLayer } from "../../rules/src/index.js";

type DepCruiserModule = {
  source: string;
  dependencies: Array<{
    resolved: string;
    module: string;
    dependencyTypes?: string[];
  }>;
};

type DepCruiserOutput = {
  modules: DepCruiserModule[];
};

export function parseDepCruiserJson(
  json: DepCruiserOutput,
  targetRoot: string,
  rules: BoundaryRules,
): ScanModel {
  const filePathSet = new Set(json.modules.map((m) => m.source));
  const edges: DependencyEdge[] = [];

  for (const mod of json.modules) {
    for (const dep of mod.dependencies) {
      if (filePathSet.has(dep.resolved)) {
        edges.push({
          from: mod.source,
          to: dep.resolved,
          kind: "static-import",
        });
      }
    }
  }

  const files = json.modules.map((mod) => ({
    path: mod.source,
    layer: classifyLayer(mod.source, rules),
    loc: 0,
    outgoingImports: mod.dependencies.length,
    incomingDependents: 0,
    tags: [],
  }));

  const incomingCounts = new Map<string, number>();
  for (const edge of edges) {
    incomingCounts.set(edge.to, (incomingCounts.get(edge.to) ?? 0) + 1);
  }

  const filesWithIncoming = files.map((node) => ({
    ...node,
    incomingDependents: incomingCounts.get(node.path) ?? 0,
  }));

  return { targetRoot, files: filesWithIncoming, edges };
}
