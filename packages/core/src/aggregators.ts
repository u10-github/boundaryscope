import type {
  BoundaryGuardStrength,
  BoundaryModelReview,
  BoundaryRules,
  DependencyEdge,
  ExecutiveDiagnosis,
  FileNode,
  Finding,
  Layer,
  LayerDependencyMatrix,
  RefactorCandidate,
  SuspiciousDependency,
} from "./model.js";

const ALL_LAYERS: Layer[] = ["ui", "usecase", "domain", "adapter", "infra", "shared", "unknown"];

function countFixedSegments(pattern: string): number {
  return pattern.split("/").filter((seg) => seg.length > 0 && !seg.includes("*")).length;
}

function isGlobAllFiles(segments: string[]): boolean {
  return segments.length === 1 && segments[0] === "**";
}

function isEffectivelyBroad(path: string): boolean {
  if (path === "**/*" || path === "**") return true;
  const segments = path.split("/").filter((s) => s.length > 0);
  if (isGlobAllFiles(segments)) return true;
  return countFixedSegments(path) <= 2;
}

export function buildLayerDependencyMatrix(
  files: FileNode[],
  edges: DependencyEdge[],
): LayerDependencyMatrix {
  const matrix = {} as LayerDependencyMatrix;
  for (const fromLayer of ALL_LAYERS) {
    matrix[fromLayer] = {} as Record<Layer, number>;
    for (const toLayer of ALL_LAYERS) {
      matrix[fromLayer][toLayer] = 0;
    }
  }

  const fileByPath = new Map(files.map((f) => [f.path, f]));

  for (const edge of edges) {
    const from = fileByPath.get(edge.from);
    const to = fileByPath.get(edge.to);
    if (!from || !to) continue;
    matrix[from.layer][to.layer] += 1;
  }

  return matrix;
}

export function assessBoundaryGuardStrength(rules: BoundaryRules): {
  strength: BoundaryGuardStrength;
  reason: string;
} {
  if (rules.layers.length === 0) {
    return { strength: "unknown", reason: "No boundary rules provided." };
  }

  let broadPathCount = 0;
  let totalPathCount = 0;
  let totalCanImport = 0;

  for (const rule of rules.layers) {
    for (const path of rule.paths) {
      totalPathCount += 1;
      if (isEffectivelyBroad(path)) {
        broadPathCount += 1;
      }
    }
    totalCanImport += rule.canImport.length;
  }

  const avgCanImport = totalCanImport / rules.layers.length;
  const broadRatio = totalPathCount > 0 ? broadPathCount / totalPathCount : 0;

  if (broadRatio > 0.5 && avgCanImport >= 2) {
    return {
      strength: "permissive",
      reason: `${Math.round(broadRatio * 100)}% of paths are broadly scoped and average canImport is ${avgCanImport.toFixed(1)}, indicating permissive rules.`,
    };
  }

  if (broadRatio > 0.5) {
    return {
      strength: "permissive",
      reason: `${Math.round(broadRatio * 100)}% of paths are broadly scoped, making rules permissive.`,
    };
  }

  if (avgCanImport >= 4) {
    return {
      strength: "permissive",
      reason: `Average canImport is ${avgCanImport.toFixed(1)}, which is relatively permissive.`,
    };
  }

  if (broadRatio <= 0.3 && avgCanImport <= 2) {
    return {
      strength: "moderate",
      reason: "Most paths are specific and canImport lists are limited.",
    };
  }

  return {
    strength: "moderate",
    reason: "Rules provide reasonable path specificity and import constraints.",
  };
}

export function buildBoundaryModelReview(
  rules: BoundaryRules,
  matrix: LayerDependencyMatrix,
  findings: Finding[],
  files: FileNode[],
): BoundaryModelReview {
  const missingGuardrails: string[] = [];
  const humanDecisionsNeeded: string[] = [];
  const usedLayers = getLayersWithEdges(matrix);
  const definedLayerNames = new Set(rules.layers.map((r) => r.layer));

  for (const layer of usedLayers) {
    if (!definedLayerNames.has(layer)) {
      missingGuardrails.push(`Layer "${layer}" has dependencies but no rule definition.`);
    }
  }

  for (const rule of rules.layers) {
    if (rule.canImport.length === 0) {
      missingGuardrails.push(
        `Layer "${rule.layer}" has no canImport entries, which may block all cross-layer dependencies.`,
      );
    }
    if (rule.canImport.includes(rule.layer) && rule.canImport.length === 1) {
      missingGuardrails.push(
        `Layer "${rule.layer}" can only import itself, which may be too restrictive.`,
      );
    }
  }

  const boundaryViolations = findings.filter((f) => f.kind === "boundary-violation");

  const plausible = rules.layers.length > 0 && boundaryViolations.length <= findings.length;

  const unknownFiles = files.filter((f) => f.layer === "unknown");
  const classifiedRatio =
    files.length > 0 ? (files.length - unknownFiles.length) / files.length : 0;

  if (boundaryViolations.length === 0 && rules.layers.every((r) => r.canImport.length >= 3)) {
    humanDecisionsNeeded.push(
      "Zero violations with permissive canImport lists may hide architecture risk. Consider tightening rules to verify guard strength.",
    );
  }

  if (boundaryViolations.length === 0 && classifiedRatio >= 0.8) {
    let broadPathCount = 0;
    let totalPathCount = 0;
    for (const rule of rules.layers) {
      for (const path of rule.paths) {
        totalPathCount += 1;
        if (isEffectivelyBroad(path)) {
          broadPathCount += 1;
        }
      }
    }
    const broadRatio = totalPathCount > 0 ? broadPathCount / totalPathCount : 0;
    if (broadRatio > 0.5) {
      humanDecisionsNeeded.push(
        "All files are classified and no violations detected, but rules are broadly scoped. " +
          "The boundary model is useful for classification but may be too permissive as an architecture guard.",
      );
    }
  }

  return {
    plausible,
    missingGuardrails,
    humanDecisionsNeeded,
  };
}

function getLayersWithEdges(matrix: LayerDependencyMatrix): Layer[] {
  const layers = new Set<Layer>();
  for (const [fromLayer, toMap] of Object.entries(matrix)) {
    for (const [toLayer, count] of Object.entries(toMap)) {
      if (count > 0) {
        layers.add(fromLayer as Layer);
        layers.add(toLayer as Layer);
      }
    }
  }
  return Array.from(layers);
}

const ALL_SELF_LAYERS: Layer[] = ["ui", "usecase", "domain", "adapter", "infra", "shared"];

const SUSPICIOUS_DIRECTIONS: Array<{
  from: Layer;
  to: Layer;
  risk: "suspicious" | "risky" | "expected";
}> = [
  ...ALL_SELF_LAYERS.map((l) => ({ from: l, to: l, risk: "expected" as const })),
  { from: "ui", to: "usecase", risk: "expected" },
  { from: "ui", to: "domain", risk: "expected" },
  { from: "ui", to: "shared", risk: "expected" },
  { from: "ui", to: "adapter", risk: "suspicious" },
  { from: "ui", to: "infra", risk: "risky" },
  { from: "usecase", to: "domain", risk: "expected" },
  { from: "usecase", to: "adapter", risk: "expected" },
  { from: "usecase", to: "shared", risk: "expected" },
  { from: "domain", to: "shared", risk: "expected" },
  { from: "domain", to: "adapter", risk: "suspicious" },
  { from: "domain", to: "infra", risk: "suspicious" },
  { from: "adapter", to: "domain", risk: "expected" },
  { from: "adapter", to: "shared", risk: "expected" },
  { from: "adapter", to: "infra", risk: "expected" },
  { from: "infra", to: "domain", risk: "expected" },
  { from: "infra", to: "shared", risk: "expected" },
  { from: "shared", to: "ui", risk: "suspicious" },
  { from: "shared", to: "adapter", risk: "suspicious" },
  { from: "usecase", to: "ui", risk: "suspicious" },
  { from: "adapter", to: "ui", risk: "suspicious" },
  { from: "domain", to: "ui", risk: "suspicious" },
  { from: "infra", to: "ui", risk: "suspicious" },
];

export function buildSuspiciousDependencies(matrix: LayerDependencyMatrix): SuspiciousDependency[] {
  const result: SuspiciousDependency[] = [];
  const directionMap = new Map(SUSPICIOUS_DIRECTIONS.map((d) => [`${d.from}->${d.to}`, d.risk]));

  for (const [fromLayer, toMap] of Object.entries(matrix)) {
    for (const [toLayer, count] of Object.entries(toMap)) {
      if (count === 0) continue;

      const key = `${fromLayer}->${toLayer}`;
      const risk = directionMap.get(key);
      if (!risk) continue;
      result.push({
        from: fromLayer as Layer,
        to: toLayer as Layer,
        risk,
        count,
      });
    }
  }

  result.sort((a, b) => {
    const riskWeight: Record<string, number> = { risky: 3, suspicious: 2, expected: 0 };
    return (riskWeight[b.risk] ?? 0) - (riskWeight[a.risk] ?? 0);
  });

  return result;
}

export function buildRefactorCandidates(
  findings: Finding[],
  files: FileNode[],
): RefactorCandidate[] {
  const responsibilityFindings = findings.filter((f) => f.kind === "responsibility-concentration");

  return responsibilityFindings.slice(0, 5).map((finding) => {
    const file = files.find((f) => f.path === finding.file);
    const tags = file?.tags ?? [];
    return {
      file: finding.file,
      loc: file?.loc ?? 0,
      tags,
      riskReason: finding.message,
      safeFirstMove: buildSafeFirstMove(tags, finding),
      doNotChangeYet: buildDoNotChange(tags),
      suggestedVerification: "npm run verify",
    };
  });
}

function buildSafeFirstMove(tags: string[], finding: Finding): string {
  if (finding.suggestedFirstStep && !finding.suggestedFirstStep.startsWith("Split the largest")) {
    return finding.suggestedFirstStep;
  }

  if (tags.includes("ui") && (tags.includes("state") || tags.includes("routing"))) {
    return "Extract one display-only section into a child component without moving state or API behavior.";
  }

  if (tags.includes("state") || tags.includes("routing")) {
    return "Extract one state concern into a dedicated hook or store.";
  }

  if (tags.includes("transport") || tags.includes("persistence")) {
    return "Extract one data-fetching or persistence concern into a dedicated service.";
  }

  if (tags.includes("mapping")) {
    return "Extract one data-mapping concern into a separate transformer module.";
  }

  if (tags.includes("ui") || tags.includes("style")) {
    return "Extract one visual section into a child component.";
  }

  return "Split the largest non-UI responsibility into a smaller module without changing external behavior.";
}

function buildDoNotChange(tags: string[]): string[] {
  const restrictions: string[] = [];

  if (tags.includes("state") || tags.includes("routing")) {
    restrictions.push("Do not rewrite state management logic.");
    restrictions.push("Do not change API contracts or persistence schema.");
  }

  if (tags.includes("transport")) {
    restrictions.push("Do not change API response contracts.");
    restrictions.push("Do not modify authentication or session handling.");
  }

  if (tags.includes("persistence")) {
    restrictions.push("Do not change data storage schema.");
    restrictions.push("Do not modify cache invalidation strategy.");
  }

  if (tags.includes("ui")) {
    restrictions.push("Do not change visible user-facing behavior.");
  }

  if (restrictions.length === 0) {
    restrictions.push("Do not change public exports or contracts.");
  }

  return restrictions;
}

export function buildExecutiveDiagnosis(
  findings: Finding[],
  files: FileNode[],
  _rules: BoundaryRules,
  matrix: LayerDependencyMatrix,
  guardStrength: { strength: BoundaryGuardStrength; reason: string },
): ExecutiveDiagnosis {
  const responsibilityFindings = findings.filter((f) => f.kind === "responsibility-concentration");
  const boundaryViolations = findings.filter((f) => f.kind === "boundary-violation");

  const errorFindings = findings.filter((f) => f.severity === "error");

  const hasRiskyEdges = hasRiskyDependencies(matrix);

  const noRules = guardStrength.strength === "unknown";
  const needsAttention = errorFindings.length > 0 || hasRiskyEdges || noRules;
  const overallStatus = needsAttention ? "needs_attention" : "healthy";

  let mainRisk = "No significant risks detected.";
  if (noRules) {
    mainRisk = "No boundary rules provided. Classification is unavailable or unreliable.";
  } else if (responsibilityFindings.length > 0 && boundaryViolations.length > 0) {
    mainRisk = "Both responsibility concentration and boundary violations detected.";
  } else if (responsibilityFindings.length > 0) {
    mainRisk = "Responsibility concentration in large or multi-tag files.";
  } else if (boundaryViolations.length > 0) {
    mainRisk = "Boundary violations across layers.";
  } else if (hasRiskyEdges) {
    mainRisk = "Suspicious cross-layer dependency directions exist, even if not formal violations.";
  }

  const firstError = errorFindings[0];
  let firstSafeAction = "No action needed.";
  if (firstError?.kind === "responsibility-concentration") {
    firstSafeAction = firstError.suggestedFirstStep;
  } else if (firstError?.kind === "boundary-violation") {
    firstSafeAction = firstError.suggestedFirstStep;
  } else if (responsibilityFindings.length > 0) {
    firstSafeAction = responsibilityFindings[0]!.suggestedFirstStep;
  }

  const unknownCount = files.filter((f) => f.layer === "unknown").length;
  const unknownRatio = files.length > 0 ? unknownCount / files.length : 0;
  let classificationConfidence: string;
  if (guardStrength.strength === "unknown" || files.length === 0) {
    classificationConfidence = "low";
  } else if (unknownRatio > 0.2) {
    classificationConfidence = "medium";
  } else {
    classificationConfidence = "high";
  }

  return {
    overallStatus,
    classificationConfidence,
    boundaryGuardStrength: guardStrength.strength,
    mainRisk,
    firstSafeAction,
  };
}

function hasRiskyDependencies(matrix: LayerDependencyMatrix): boolean {
  for (const [fromLayer, toMap] of Object.entries(matrix)) {
    for (const [toLayer, count] of Object.entries(toMap)) {
      if (count === 0) continue;
      const key = `${fromLayer}->${toLayer}`;
      const direction = SUSPICIOUS_DIRECTIONS.find((d) => `${d.from}->${d.to}` === key);
      if (direction && (direction.risk === "risky" || direction.risk === "suspicious")) {
        return true;
      }
    }
  }
  return false;
}
