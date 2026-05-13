import type { BoundaryScopeReport, BoundaryRules, ScanModel } from "../../core/src/index.js";
import {
  analyzeBoundaryViolations,
  analyzeResponsibilityConcentration,
  assessBoundaryGuardStrength,
  buildBoundaryModelReview,
  buildExecutiveDiagnosis,
  buildLayerDependencyMatrix,
  buildRefactorCandidates,
  buildSuspiciousDependencies,
} from "../../core/src/index.js";

export function buildReport(
  scan: ScanModel,
  rules: BoundaryRules,
  generatedAt = new Date().toISOString(),
): BoundaryScopeReport {
  const responsibilityFindings = analyzeResponsibilityConcentration(scan.files);
  const boundaryFindings = analyzeBoundaryViolations(scan.files, scan.edges, rules);
  const findings = [...responsibilityFindings, ...boundaryFindings];

  const matrix = buildLayerDependencyMatrix(scan.files, scan.edges);
  const guardStrength = assessBoundaryGuardStrength(rules);
  const diagnosis = buildExecutiveDiagnosis(findings, scan.files, rules, matrix, guardStrength);
  const boundaryModelReview = buildBoundaryModelReview(rules, matrix, findings, scan.files);
  const suspiciousDependencies = buildSuspiciousDependencies(matrix);
  const refactorCandidates = buildRefactorCandidates(findings, scan.files);

  return {
    generatedAt,
    targetRoot: scan.targetRoot,
    files: scan.files,
    findings,
    summary: {
      fileCount: scan.files.length,
      edgeCount: scan.edges.length,
      responsibilityFindings: responsibilityFindings.length,
      boundaryViolations: boundaryFindings.length,
    },
    diagnosis,
    boundaryModelReview,
    layerDependencyMatrix: matrix,
    suspiciousDependencies,
    refactorCandidates,
  };
}
