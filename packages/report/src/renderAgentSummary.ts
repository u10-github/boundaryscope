import type { AgentState, NextAction } from "../../core/src/index.js";

export function renderAgentSummary(state: AgentState, nextAction: NextAction): string {
  const lines: string[] = [];
  lines.push("# BoundaryScope Agent Summary");
  lines.push("");
  lines.push("## Status");
  lines.push("");
  lines.push(`- Mode: ${state.mode}`);
  lines.push(`- Target: ${state.target}`);
  lines.push(
    `- No application source changes: ${state.safety.noApplicationSourceChanges ? "yes" : "no"}`,
  );
  lines.push("");
  lines.push("## Reliability");
  lines.push("");
  lines.push(`- Files scanned: ${state.metrics.filesScanned}`);
  lines.push(`- Dependency edges: ${state.metrics.edgesFound}`);
  lines.push(`- Responsibility findings: ${state.metrics.responsibilityFindings}`);
  lines.push(`- Boundary violations: ${state.metrics.boundaryViolations}`);
  lines.push(`- Classified files: ${state.metrics.classifiedFiles}`);
  lines.push(`- Unknown files: ${state.metrics.unknownFiles}`);
  lines.push(`- Unknown ratio: ${state.metrics.unknownRatio}`);
  lines.push(`- Boundary confidence: ${state.metrics.boundaryConfidence}`);
  lines.push("");
  lines.push("## Key Findings");
  lines.push("");

  const totalFindings = state.metrics.responsibilityFindings + state.metrics.boundaryViolations;
  if (totalFindings === 0) {
    lines.push("No significant findings detected.");
  } else {
    lines.push(`- ${state.metrics.responsibilityFindings} responsibility concentration risk(s)`);
    lines.push(`- ${state.metrics.boundaryViolations} boundary violation(s)`);
  }
  lines.push("");
  lines.push("## Next Action for AI Agent");
  lines.push("");
  lines.push(`- Action: ${nextAction.action}`);
  lines.push(`- Reason: ${nextAction.reason}`);
  lines.push("- Instructions:");
  for (const instruction of nextAction.instructions) {
    lines.push(`  - ${instruction}`);
  }
  lines.push(`- Verification: \`${nextAction.verificationCommand}\``);
  lines.push("");
  lines.push("## Human Review Needed");
  lines.push("");
  if (totalFindings > 0 || state.metrics.boundaryConfidence === "low") {
    lines.push("Review the report and decide which findings to address.");
  } else {
    lines.push("No human review needed at this time.");
  }
  lines.push("");

  return `${lines.join("\n")}\n`;
}
