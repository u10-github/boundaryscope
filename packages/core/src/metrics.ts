import type { BoundaryScopeReport } from "./model.js";

export type BoundaryConfidence = "high" | "medium" | "low" | "disabled";

export type AgentMetrics = {
  filesScanned: number;
  edgesFound: number;
  responsibilityFindings: number;
  boundaryViolations: number;
  classifiedFiles: number;
  unknownFiles: number;
  unknownRatio: number;
  boundaryConfidence: BoundaryConfidence;
};

export function computeAgentMetrics(
  report: BoundaryScopeReport,
  rulesProvided: boolean,
): AgentMetrics {
  const classifiedFiles = report.files.filter((f) => f.layer !== "unknown").length;
  const unknownFiles = report.files.length - classifiedFiles;
  const unknownRatio = report.files.length > 0 ? unknownFiles / report.files.length : 0;

  return {
    filesScanned: report.summary.fileCount,
    edgesFound: report.summary.edgeCount,
    responsibilityFindings: report.summary.responsibilityFindings,
    boundaryViolations: report.summary.boundaryViolations,
    classifiedFiles,
    unknownFiles,
    unknownRatio: Math.round(unknownRatio * 1000) / 1000,
    boundaryConfidence: computeBoundaryConfidence(unknownRatio, rulesProvided),
  };
}

function computeBoundaryConfidence(
  unknownRatio: number,
  rulesProvided: boolean,
): BoundaryConfidence {
  if (!rulesProvided) return "disabled";
  if (unknownRatio <= 0.2) return "high";
  if (unknownRatio <= 0.6) return "medium";
  return "low";
}
