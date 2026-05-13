import type { AgentMetrics } from "./metrics.js";

export type NextActionKind =
  | "draft_boundary_rules"
  | "refine_boundary_rules"
  | "review_findings"
  | "complete_scan";

export type ArtifactOperation = "read" | "create" | "modify" | "review" | "none";

export type ArtifactEntry = {
  path: string;
  operation: ArtifactOperation;
  purpose: string;
};

export type NextActionContext = {
  targetDirectory: string;
  rulesFile: string | null;
  outDir: string;
};

export type NextAction = {
  schemaVersion: number;
  action: NextActionKind;
  reason: string;
  inputFiles: string[];
  outputFiles: string[];
  artifacts: ArtifactEntry[];
  context: NextActionContext;
  safety: AgentSafetyScope;
  instructions: string[];
  verificationCommand: string;
  doneWhen: string[];
  forbidden: string[];
};

export type AgentStep = {
  name: string;
  status: "pending" | "running" | "done" | "failed";
};

export type AgentSafetyScope = {
  noApplicationSourceChanges: boolean;
  allowRuleFileChanges: boolean;
  allowReportFileChanges: boolean;
  commitAllowed: boolean;
  pushAllowed: boolean;
  pullRequestAllowed: boolean;
};

export type AgentState = {
  schemaVersion: number;
  target: string;
  mode: "agent-run";
  status: "scanning" | "needs_rule_refinement" | "has_findings" | "complete";
  steps: AgentStep[];
  metrics: AgentMetrics;
  nextAction: {
    kind: NextActionKind;
    file: string;
  };
  safety: AgentSafetyScope;
};

export function determineNextActionKind(metrics: AgentMetrics): NextActionKind {
  if (metrics.boundaryConfidence === "disabled") {
    return "draft_boundary_rules";
  }
  if (metrics.unknownRatio > 0.6) {
    return "refine_boundary_rules";
  }
  if (metrics.responsibilityFindings > 0 || metrics.boundaryViolations > 0) {
    return "review_findings";
  }
  return "complete_scan";
}

export function buildNextActionReason(action: NextActionKind, metrics: AgentMetrics): string {
  switch (action) {
    case "draft_boundary_rules":
      return "No boundary rules were provided. Draft initial rules to enable layer classification and boundary violation detection.";
    case "refine_boundary_rules":
      return `Boundary confidence is ${metrics.boundaryConfidence} with unknown ratio ${metrics.unknownRatio}. Add or adjust rules to classify unclassified files.`;
    case "review_findings":
      return `Scan complete with ${metrics.responsibilityFindings} responsibility findings and ${metrics.boundaryViolations} boundary violations. Review findings for action.`;
    case "complete_scan":
      return "Scan complete with no significant findings.";
  }
}

export function buildVerificationCommand(
  target: string,
  rulesPath: string | undefined,
  outDir?: string,
): string {
  const targetFlag = `--target ${target}`;
  const rulesFlag = rulesPath ? ` --rules ${rulesPath}` : "";
  const outFlag = outDir ? ` --out ${outDir}` : "";
  return `npm run agent -- ${targetFlag}${rulesFlag}${outFlag} --no-code-changes`;
}

export function buildOutputFiles(
  actionKind: NextActionKind,
  outDir: string,
  rulesPath?: string,
): string[] {
  switch (actionKind) {
    case "draft_boundary_rules":
      return [`${outDir}/boundaryscope.generated.yaml`];
    case "refine_boundary_rules":
      return [rulesPath || `${outDir}/boundaryscope.generated.yaml`];
    case "review_findings":
      return [`${outDir}/finding-decisions.md`];
    case "complete_scan":
      return [];
  }
}

export function buildArtifacts(
  actionKind: NextActionKind,
  outDir: string,
  rulesPath?: string,
): ArtifactEntry[] {
  switch (actionKind) {
    case "draft_boundary_rules":
      return [
        {
          path: `${outDir}/boundaryscope.generated.yaml`,
          operation: "create",
          purpose: "draft initial boundary rules for the target project",
        },
      ];
    case "refine_boundary_rules": {
      const targetPath = rulesPath || `${outDir}/boundaryscope.generated.yaml`;
      const operation: ArtifactOperation = rulesPath ? "modify" : "create";
      const purpose = rulesPath
        ? "refine existing boundary rules to reduce unknownRatio and false positives"
        : "create refined boundary rules candidate";
      return [{ path: targetPath, operation, purpose }];
    }
    case "review_findings":
      return [
        {
          path: `${outDir}/finding-decisions.md`,
          operation: "create",
          purpose: "document review decisions for each finding",
        },
      ];
    case "complete_scan":
      return [];
  }
}

export function buildNextActionContext(
  targetDirectory: string,
  rulesPath: string | undefined,
  outDir: string,
): NextActionContext {
  return {
    targetDirectory,
    rulesFile: rulesPath || null,
    outDir,
  };
}

export function buildSafetyScope(
  actionKind: NextActionKind,
  noCodeChanges: boolean,
): AgentSafetyScope {
  return {
    noApplicationSourceChanges: noCodeChanges,
    allowRuleFileChanges:
      actionKind === "draft_boundary_rules" || actionKind === "refine_boundary_rules",
    allowReportFileChanges: true,
    commitAllowed: false,
    pushAllowed: false,
    pullRequestAllowed: false,
  };
}

export function buildForbiddenActions(): string[] {
  return [
    "Do not edit application source files (safety.noApplicationSourceChanges=true).",
    "BoundaryScope rule/config/report artifacts may be edited only when next-action explicitly allows it.",
    "Do not commit.",
    "Do not push.",
    "Do not create a pull request.",
  ];
}

export function buildDoneWhen(action: NextActionKind): string[] {
  switch (action) {
    case "draft_boundary_rules":
      return [
        "boundaryConfidence is medium or high",
        "no obvious major unclassified prefixes remain",
      ];
    case "refine_boundary_rules":
      return [
        "unknownRatio is below 0.3 or no obvious major prefixes remain",
        "boundaryConfidence is medium or high",
        "no large class of obvious false positives remains",
      ];
    case "review_findings":
      return ["all critical findings have been reviewed", "decisions documented for each finding"];
    case "complete_scan":
      return ["no further action required"];
  }
}

export function buildInstructions(action: NextActionKind): string[] {
  switch (action) {
    case "draft_boundary_rules":
      return [
        "Review the project directory structure.",
        "Identify major source areas (e.g., apps/, packages/, src/).",
        "Create a YAML rules file with layer definitions.",
        "Prefer real directory boundaries over Clean Architecture naming.",
        "Keep test files separate from production findings.",
      ];
    case "refine_boundary_rules":
      return [
        "Review unknown path prefixes in the report.",
        "Add missing boundaries for major source areas.",
        "Do not force Clean Architecture naming.",
        "Prefer real directory boundaries.",
        "Keep test files separate from production findings.",
        "Do not edit application source files.",
      ];
    case "review_findings":
      return [
        "Review responsibility concentration findings.",
        "Review boundary violation findings.",
        "Decide which findings to address now and which to defer.",
        "Document decisions for each finding.",
      ];
    case "complete_scan":
      return ["No further action is required. Report the scan results to the human."];
  }
}
