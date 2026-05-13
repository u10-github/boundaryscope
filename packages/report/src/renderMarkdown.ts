import type {
  BoundaryRules,
  BoundaryScopeReport,
  Finding,
  Layer,
  LayerDependencyMatrix,
  SuspiciousDependency,
} from "../../core/src/index.js";

const LAYER_ORDER: Layer[] = ["ui", "usecase", "domain", "adapter", "infra", "shared", "unknown"];

export function renderMarkdown(report: BoundaryScopeReport, rules?: BoundaryRules): string {
  const lines: string[] = [];
  lines.push("# BoundaryScope Report");
  lines.push("");
  lines.push(`Generated: ${report.generatedAt}`);
  lines.push(`Target: ${report.targetRoot}`);
  lines.push("");

  appendExecutiveDiagnosis(lines, report);

  if (rules && rules.layers.length > 0) {
    appendArchitecturePolicy(lines, rules);
  }

  if (report.boundaryModelReview) {
    appendBoundaryModelReview(lines, report);
  }

  lines.push("## Classification Coverage");
  lines.push("");
  const classifiedFiles = report.files.filter((f) => f.layer !== "unknown");
  const unknownFiles = report.files.length - classifiedFiles.length;
  const unknownRatio =
    report.files.length > 0 ? ((unknownFiles / report.files.length) * 100).toFixed(1) : "0.0";
  lines.push(`- Total files: ${report.summary.fileCount}`);
  lines.push(`- Classified: ${classifiedFiles.length}`);
  lines.push(`- Unknown: ${unknownFiles} (${unknownRatio}%)`);
  lines.push(`- Edges: ${report.summary.edgeCount}`);
  lines.push(`- Responsibility findings: ${report.summary.responsibilityFindings}`);
  lines.push(`- Boundary violations: ${report.summary.boundaryViolations}`);
  lines.push("");

  if (report.layerDependencyMatrix) {
    appendLayerDependencyMatrix(lines, report.layerDependencyMatrix);
  }

  if (report.suspiciousDependencies && report.suspiciousDependencies.length > 0) {
    appendSuspiciousDependencies(lines, report.suspiciousDependencies);
  }

  const responsibilityFindings = report.findings.filter(
    (finding) => finding.kind === "responsibility-concentration",
  );
  const boundaryFindings = report.findings.filter(
    (finding) => finding.kind === "boundary-violation",
  );

  lines.push("## Responsibility Hotspots");
  lines.push("");
  if (responsibilityFindings.length === 0) {
    lines.push("No responsibility concentration findings.");
  } else {
    responsibilityFindings
      .slice(0, 10)
      .forEach((finding, index) => appendFinding(lines, finding, index + 1));
  }
  lines.push("");

  lines.push("## Boundary Findings");
  lines.push("");
  if (boundaryFindings.length === 0) {
    lines.push("No boundary violations.");
  } else {
    boundaryFindings
      .slice(0, 30)
      .forEach((finding, index) => appendFinding(lines, finding, index + 1));
  }
  lines.push("");

  const repairOrder = computeRepairOrder(report.findings);

  if (repairOrder.length > 1) {
    lines.push("## Recommended Repair Order");
    lines.push("");
    lines.push(
      "Findings ordered from safest to most invasive. Start with shared-layer and adapter violations before tackling god files.",
    );
    lines.push("");
    repairOrder.forEach((finding, index) => {
      const priorityLabel = getRepairPriorityLabel(finding);
      lines.push(`### ${index + 1}. ${priorityLabel}`);
      lines.push("");
      lines.push(`- File: \`${finding.file}\``);
      lines.push(`- Kind: ${finding.kind}`);
      lines.push(`- Message: ${finding.message}`);
      if (finding.relatedFile) {
        lines.push(`- Related: \`${finding.relatedFile}\``);
      }
      lines.push(`- Confidence: ${finding.confidence}`);
      lines.push("");
    });
  }

  lines.push("## Top Refactor Candidates");
  lines.push("");
  if (report.refactorCandidates && report.refactorCandidates.length > 0) {
    report.refactorCandidates.forEach((candidate, index) => {
      lines.push(`### ${index + 1}. ${candidate.file}`);
      lines.push("");
      lines.push(`- LOC: ${candidate.loc}`);
      lines.push(`- Tags: ${candidate.tags.join(", ")}`);
      lines.push(`- Why risky: ${candidate.riskReason}`);
      lines.push("");
      lines.push("Safe first move:");
      lines.push(`- ${candidate.safeFirstMove}`);
      lines.push("");
      lines.push("What not to change yet:");
      for (const item of candidate.doNotChangeYet) {
        lines.push(`- ${item}`);
      }
      lines.push("");
      lines.push(`Verification: \`${candidate.suggestedVerification}\``);
      lines.push("");
    });
  } else {
    lines.push("No refactor candidates identified. The codebase appears well-structured.");
    lines.push("");
  }

  lines.push("## AI Handoff Notes");
  lines.push("");
  lines.push(
    "Use these findings as architecture guardrails before asking an AI agent to modify the codebase.",
  );
  lines.push(
    "Ask the agent to preserve behavior, avoid scope expansion, and re-run BoundaryScope after refactoring.",
  );
  lines.push("");

  const topFindings = report.findings.slice(0, 10);
  const firstTarget = repairOrder.length > 0 ? repairOrder[0] : topFindings[0];
  if (topFindings.length > 0) {
    lines.push("## AI Refactor Prompts");
    lines.push("");
    if (firstTarget) {
      appendSingleFixPrompt(lines, firstTarget);
    }
    topFindings.forEach((finding, index) => appendAiPrompt(lines, finding, index + 1));
  }

  return `${lines.join("\n")}\n`;
}

function appendExecutiveDiagnosis(lines: string[], report: BoundaryScopeReport): void {
  const d = report.diagnosis;
  if (!d) return;

  lines.push("## Executive Diagnosis");
  lines.push("");

  const statusIcon = d.overallStatus === "needs_attention" ? "Attention needed" : "Healthy";
  lines.push(`- Overall status: ${statusIcon}`);
  lines.push(`- Classification confidence: ${d.classificationConfidence}`);
  lines.push(`- Boundary guard strength: ${d.boundaryGuardStrength}`);
  lines.push(`- Main risk: ${d.mainRisk}`);
  lines.push(`- First safe action: ${d.firstSafeAction}`);
  lines.push("");

  if (d.boundaryGuardStrength === "permissive") {
    const hasViolations = report.summary.boundaryViolations > 0;
    if (hasViolations) {
      lines.push(
        "> Note: Boundary rules are permissive, which may allow architecture drift " +
          "even when violations are detected.",
      );
    } else {
      lines.push(
        "> Note: No boundary violations were detected, but the current rules may be permissive. " +
          "Zero violations does not necessarily mean zero architecture risk.",
      );
    }
    lines.push("");
  }
}

function appendBoundaryModelReview(lines: string[], report: BoundaryScopeReport): void {
  const review = report.boundaryModelReview!;
  lines.push("## Boundary Model Review");
  lines.push("");

  lines.push(`- Model plausible: ${review.plausible ? "yes" : "no"}`);
  if (review.tooPermissiveReason) {
    lines.push(`- Too permissive: ${review.tooPermissiveReason}`);
  }
  lines.push("");

  if (review.missingGuardrails.length > 0) {
    lines.push("### Missing or weak guardrails");
    lines.push("");
    for (const item of review.missingGuardrails) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }

  if (review.humanDecisionsNeeded.length > 0) {
    lines.push("### Human decisions needed");
    lines.push("");
    for (const item of review.humanDecisionsNeeded) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }
}

function appendLayerDependencyMatrix(lines: string[], matrix: LayerDependencyMatrix): void {
  lines.push("## Cross-layer Dependency Matrix");
  lines.push("");
  lines.push("| From \\ To | " + LAYER_ORDER.join(" | ") + " |");
  lines.push("|" + ["---:", ...LAYER_ORDER.map(() => "---:")].join("|") + "|");

  for (const fromLayer of LAYER_ORDER) {
    const row: string[] = [fromLayer];
    for (const toLayer of LAYER_ORDER) {
      const count = matrix[fromLayer]?.[toLayer] ?? 0;
      row.push(count > 0 ? count.toString() : "-");
    }
    lines.push("| " + row.join(" | ") + " |");
  }
  lines.push("");
}

function appendSuspiciousDependencies(lines: string[], deps: SuspiciousDependency[]): void {
  lines.push("## Suspicious Dependency Directions");
  lines.push("");
  lines.push(
    "Dependency directions that may be worth reviewing, even if allowed by current rules.",
  );
  lines.push("");
  lines.push("| Direction | Count | Risk |");
  lines.push("| --- | ---: | --- |");

  const nonExpected = deps.filter((d) => d.risk !== "expected");
  if (nonExpected.length === 0) {
    lines.push("| No suspicious or risky dependency directions found. | | |");
  } else {
    for (const dep of nonExpected) {
      lines.push(`| ${dep.from} → ${dep.to} | ${dep.count} | ${dep.risk} |`);
    }
  }
  lines.push("");
}

function appendAiPrompt(lines: string[], finding: Finding, index: number): void {
  lines.push(`### ${index}. Prompt for ${finding.kind}`);
  lines.push("");
  lines.push("```text");
  lines.push(`Please refactor \`${finding.file}\` without changing visible behavior.`);
  lines.push("");
  lines.push("Detected issue:");
  lines.push(`- ${finding.message}`);
  if (finding.rule) {
    lines.push(`- Rule: ${finding.rule}`);
  }
  lines.push("");
  lines.push("Evidence:");
  for (const item of finding.evidence) {
    lines.push(`- ${item}`);
  }
  lines.push("");
  if (finding.whyNow.length > 0) {
    lines.push("Why address this now:");
    for (const item of finding.whyNow) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }
  lines.push("Goal:");
  lines.push(`- ${finding.suggestedFirstStep}`);
  lines.push("");
  lines.push("Constraints:");
  lines.push("- Do not change public routes or API contracts.");
  lines.push("- Do not change visible user-facing behavior.");
  lines.push("- Do not add LLM or hosted service behavior.");
  lines.push("- Keep changes small, reversible, and self-contained.");
  lines.push("");
  lines.push("Verification:");
  lines.push("- typecheck: npm run typecheck");
  lines.push("- tests: npm run test");
  lines.push("- rescan: npm run scan -- --target .");
  lines.push("```");
  lines.push("");
}

function appendFinding(lines: string[], finding: Finding, index: number): void {
  lines.push(`### ${index}. ${finding.file}`);
  lines.push("");
  lines.push(`- Severity: ${finding.severity}`);
  lines.push(`- Type: ${finding.kind}`);
  lines.push(`- Message: ${finding.message}`);
  lines.push(`- Confidence: ${finding.confidence}`);
  lines.push(`- Evidence strength: ${finding.evidenceStrength}`);
  lines.push(`- False positive risk: ${finding.falsePositiveRisk}`);
  if (finding.relatedFile) {
    lines.push(`- Related file: ${finding.relatedFile}`);
  }
  if (finding.rule) {
    lines.push(`- Rule: ${finding.rule}`);
  }
  lines.push("- Evidence:");
  for (const item of finding.evidence) {
    lines.push(`  - ${item}`);
  }
  lines.push(`- Suggested first step: ${finding.suggestedFirstStep}`);
  if (finding.whyNow.length > 0) {
    lines.push("- Why now:");
    for (const item of finding.whyNow) {
      lines.push(`  - ${item}`);
    }
  }
  lines.push("");
}

function appendArchitecturePolicy(lines: string[], rules: BoundaryRules): void {
  lines.push("## Architecture Policy");
  lines.push("");
  lines.push("This project follows a layered architecture with the following dependency rules:");
  lines.push("");

  const allLayers = rules.layers.map((r) => r.layer);
  for (const rule of rules.layers) {
    const forbidden = allLayers.filter((l) => !rule.canImport.includes(l) && l !== rule.layer);
    const allowed = rule.canImport;
    if (allowed.length > 0) {
      lines.push(
        `- **${rule.layer}** layer may import: ${allowed.join(", ")}. ` +
          `It must not know: ${forbidden.join(", ")}.`,
      );
    } else {
      lines.push(`- **${rule.layer}** layer may import nothing outside itself.`);
    }
  }
  lines.push("");
  lines.push(
    "These rules define which cross-layer dependencies are permitted. " +
      "Violations indicate that code may be crossing architectural boundaries it should not.",
  );
  lines.push("");
}

function computeRepairOrder(findings: Finding[]): Finding[] {
  return [...findings].sort((a, b) => getRepairPriority(a) - getRepairPriority(b));
}

function getRepairPriority(finding: Finding): number {
  if (finding.kind === "responsibility-concentration") {
    return 30;
  }

  if (finding.rule) {
    const parts = finding.rule.split("-must-not-import-");
    if (parts.length === 2) {
      const fromLayer = parts[0];
      if (fromLayer === "shared") return 0;
      if (fromLayer === "adapter") return 10;
      if (fromLayer === "domain") return 20;
      if (fromLayer === "infra") return 25;
    }
  }

  return 30;
}

function getRepairPriorityLabel(finding: Finding): string {
  if (finding.kind === "responsibility-concentration") {
    return `Responsibility concentration: ${finding.file}`;
  }

  if (finding.rule) {
    const parts = finding.rule.split("-must-not-import-");
    if (parts.length === 2) {
      const fromLayer = parts[0];
      const toLayer = parts[1];
      if (fromLayer === "shared") {
        return `Shared layer violation: ${fromLayer} → ${toLayer}`;
      }
      if (fromLayer === "adapter") {
        return `Adapter-to-layer violation: ${fromLayer} → ${toLayer}`;
      }
      if (fromLayer === "domain") {
        return `Domain-to-layer violation: ${fromLayer} → ${toLayer}`;
      }
      return `Boundary violation: ${fromLayer} → ${toLayer}`;
    }
  }

  return "Boundary violation";
}

function appendSingleFixPrompt(lines: string[], finding: Finding): void {
  lines.push("### 1. Single conservative fix (recommended first step)");
  lines.push("");
  lines.push("```text");
  lines.push(
    `Fix the highest-priority finding: \`${finding.file}\` without changing visible behavior.`,
  );
  lines.push("");
  lines.push("Detected issue:");
  lines.push(`- ${finding.message}`);
  if (finding.rule) {
    lines.push(`- Rule: ${finding.rule}`);
  }
  lines.push("");
  if (finding.whyNow.length > 0) {
    lines.push("Why address this now:");
    for (const item of finding.whyNow) {
      lines.push(`- ${item}`);
    }
    lines.push("");
  }
  lines.push("Goal:");
  lines.push(`- ${finding.suggestedFirstStep}`);
  lines.push("");
  lines.push("Constraints:");
  lines.push("- Change only this one file or a minimal set of related files.");
  lines.push("- Do not change public routes or API contracts.");
  lines.push("- Do not change visible user-facing behavior.");
  lines.push("- Keep changes small, reversible, and self-contained.");
  lines.push("");
  lines.push("Verification:");
  lines.push("- typecheck: npm run typecheck");
  lines.push("- tests: npm run test");
  lines.push("- rescan: npm run scan -- --target .");
  lines.push("```");
  lines.push("");
}
