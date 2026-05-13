import type { BoundaryRules, DependencyEdge, FileNode, Finding, Layer } from "./model.js";

const RESPONSIBILITY_TAG_THRESHOLD = 4;
const LOC_MEDIUM_THRESHOLD = 300;
const LOC_HIGH_THRESHOLD = 500;
const OUTGOING_MEDIUM_THRESHOLD = 12;
const OUTGOING_HIGH_THRESHOLD = 24;
const INCOMING_SHARED_THRESHOLD = 12;

export function analyzeResponsibilityConcentration(files: FileNode[]): Finding[] {
  return files
    .map((file): Finding | null => {
      const evidence: string[] = [];
      let score = 0;

      if (file.tags.length >= RESPONSIBILITY_TAG_THRESHOLD) {
        score += 3;
        evidence.push(`responsibility tags: ${file.tags.join(", ")}`);
      }

      if (file.loc >= LOC_HIGH_THRESHOLD) {
        score += 3;
        evidence.push(`LOC is high: ${file.loc}`);
      } else if (file.loc >= LOC_MEDIUM_THRESHOLD) {
        score += 1;
        evidence.push(`LOC is medium: ${file.loc}`);
      }

      if (file.outgoingImports >= OUTGOING_HIGH_THRESHOLD) {
        score += 3;
        evidence.push(`outgoing imports are high: ${file.outgoingImports}`);
      } else if (file.outgoingImports >= OUTGOING_MEDIUM_THRESHOLD) {
        score += 1;
        evidence.push(`outgoing imports are medium: ${file.outgoingImports}`);
      }

      if (file.layer === "shared" && file.incomingDependents >= INCOMING_SHARED_THRESHOLD) {
        score += 2;
        evidence.push(`shared file has many dependents: ${file.incomingDependents}`);
      }

      if (score < 3) {
        return null;
      }

      const severity = score >= 6 ? "error" : "warn";
      const confidence: "high" | "medium" | "low" = score >= 6 ? "high" : "medium";
      const falsePositiveRisk: "low" | "medium" | "high" = score >= 6 ? "low" : "medium";
      const whyNow: string[] = [];
      if (file.tags.includes("ui") && file.tags.includes("persistence")) {
        whyNow.push(
          "Delaying this may cause future persistence and I/O changes to spread across UI components.",
        );
      }
      if (file.tags.includes("ui") && file.tags.includes("transport")) {
        whyNow.push(
          "Delaying this may cause future API logic to become coupled with view-layer code.",
        );
      }
      if (file.tags.length >= 4) {
        whyNow.push(
          "Splitting early reduces future merge conflicts and makes the codebase easier to navigate.",
        );
      }
      if (whyNow.length === 0) {
        whyNow.push("This is a safe early refactor because behavior can be preserved.");
      }
      return {
        kind: "responsibility-concentration",
        severity,
        confidence,
        evidenceStrength: "function-call",
        falsePositiveRisk,
        whyNow,
        file: file.path,
        message: `${file.path} may be concentrating too many responsibilities.`,
        evidence,
        suggestedFirstStep: buildResponsibilitySuggestion(file),
      };
    })
    .filter((finding): finding is Finding => finding !== null)
    .sort((a, b) => severityWeight(b.severity) - severityWeight(a.severity));
}

export function analyzeBoundaryViolations(
  files: FileNode[],
  edges: DependencyEdge[],
  rules: BoundaryRules,
): Finding[] {
  const fileByPath = new Map(files.map((file) => [file.path, file]));

  return edges
    .map((edge): Finding | null => {
      const from = fileByPath.get(edge.from);
      const to = fileByPath.get(edge.to);

      if (!from || !to) {
        return null;
      }

      if (from.layer === "unknown" || to.layer === "unknown") {
        return null;
      }

      const rule = rules.layers.find((candidate) => candidate.layer === from.layer);
      if (!rule) {
        return null;
      }

      if (rule.canImport.includes(to.layer)) {
        return null;
      }

      return {
        kind: "boundary-violation",
        severity: "error",
        confidence: "high",
        evidenceStrength: "direct-import",
        falsePositiveRisk: "low",
        whyNow: [
          "Cross-layer dependency violations tend to attract more violations over time if left unaddressed.",
        ],
        file: from.path,
        relatedFile: to.path,
        rule: `${from.layer}-must-not-import-${to.layer}`,
        message: `${from.path} (${from.layer}) imports ${to.path} (${to.layer}), which is outside the allowed boundary.`,
        evidence: [
          `edge: ${from.path} -> ${to.path}`,
          `allowed imports for ${from.layer}: ${rule.canImport.join(", ")}`,
        ],
        suggestedFirstStep: buildBoundarySuggestion(from.layer, to.layer),
      };
    })
    .filter((finding): finding is Finding => finding !== null);
}

function buildResponsibilitySuggestion(file: FileNode): string {
  if (file.tags.includes("ui") && file.tags.includes("persistence")) {
    return "Extract persistence access into a usecase hook or adapter while keeping UI behavior unchanged.";
  }

  if (file.tags.includes("ui") && file.tags.includes("transport")) {
    return "Extract API access into a usecase hook and keep the component focused on rendering and orchestration.";
  }

  if (file.tags.includes("transport") && file.tags.includes("mapping")) {
    return "Separate transport from response-to-view-model mapping.";
  }

  return "Split the largest non-UI responsibility into a smaller module without changing external behavior.";
}

function buildBoundarySuggestion(fromLayer: Layer, toLayer: Layer): string {
  if (fromLayer === "ui" && toLayer === "adapter") {
    return "Route the dependency through a usecase hook instead of importing the adapter directly from UI.";
  }

  if (fromLayer === "domain") {
    return "Move runtime or infrastructure access out of domain and into an adapter.";
  }

  if (fromLayer === "shared") {
    return "Move feature-specific logic out of shared, or depend only on other shared primitives.";
  }

  return "Introduce or use an allowed intermediate layer instead of importing across this boundary directly.";
}

function severityWeight(severity: Finding["severity"]): number {
  if (severity === "error") return 2;
  if (severity === "warn") return 1;
  return 0;
}
