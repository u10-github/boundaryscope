import { describe, expect, it } from "vitest";
import {
  computeAgentMetrics,
  determineNextActionKind,
  buildNextActionReason,
  buildInstructions,
  buildVerificationCommand,
  buildForbiddenActions,
  buildDoneWhen,
  buildOutputFiles,
  buildArtifacts,
  buildNextActionContext,
  buildSafetyScope,
} from "../packages/core/src/index.js";
import {
  renderAgentState,
  renderNextAction,
  renderAgentSummary,
} from "../packages/report/src/index.js";
import type { BoundaryScopeReport, FileNode } from "../packages/core/src/index.js";

function makeReport(overrides?: Partial<BoundaryScopeReport>): BoundaryScopeReport {
  return {
    generatedAt: "2026-01-01T00:00:00.000Z",
    targetRoot: ".",
    files: [],
    findings: [],
    summary: { fileCount: 0, edgeCount: 0, responsibilityFindings: 0, boundaryViolations: 0 },
    ...overrides,
  };
}

describe("computeAgentMetrics", () => {
  it("returns filesScanned from report summary", () => {
    const report = makeReport({
      summary: { fileCount: 10, edgeCount: 20, responsibilityFindings: 3, boundaryViolations: 2 },
    });
    const metrics = computeAgentMetrics(report, true);
    expect(metrics.filesScanned).toBe(10);
    expect(metrics.edgesFound).toBe(20);
    expect(metrics.responsibilityFindings).toBe(3);
    expect(metrics.boundaryViolations).toBe(2);
  });

  it("computes unknown ratio correctly", () => {
    const files: FileNode[] = [
      { path: "a.ts", layer: "ui", loc: 1, outgoingImports: 0, incomingDependents: 0, tags: [] },
      { path: "b.ts", layer: "ui", loc: 1, outgoingImports: 0, incomingDependents: 0, tags: [] },
      {
        path: "c.ts",
        layer: "unknown",
        loc: 1,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const report = makeReport({
      files,
      summary: { fileCount: 3, edgeCount: 0, responsibilityFindings: 0, boundaryViolations: 0 },
    });
    const metrics = computeAgentMetrics(report, true);
    expect(metrics.unknownRatio).toBeCloseTo(0.333, 2);
    expect(metrics.classifiedFiles).toBe(2);
    expect(metrics.unknownFiles).toBe(1);
  });

  it("returns confidence high when unknownRatio <= 0.2", () => {
    const files: FileNode[] = [
      { path: "a.ts", layer: "ui", loc: 1, outgoingImports: 0, incomingDependents: 0, tags: [] },
    ];
    const report = makeReport({
      files,
      summary: { fileCount: 1, edgeCount: 0, responsibilityFindings: 0, boundaryViolations: 0 },
    });
    expect(computeAgentMetrics(report, true).boundaryConfidence).toBe("high");
  });

  it("returns confidence medium when unknownRatio <= 0.6", () => {
    const files: FileNode[] = [
      { path: "a.ts", layer: "ui", loc: 1, outgoingImports: 0, incomingDependents: 0, tags: [] },
      {
        path: "b.ts",
        layer: "unknown",
        loc: 1,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const report = makeReport({
      files,
      summary: { fileCount: 2, edgeCount: 0, responsibilityFindings: 0, boundaryViolations: 0 },
    });
    expect(computeAgentMetrics(report, true).boundaryConfidence).toBe("medium");
  });

  it("returns confidence low when unknownRatio > 0.6", () => {
    const files: FileNode[] = [
      {
        path: "a.ts",
        layer: "unknown",
        loc: 1,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "b.ts",
        layer: "unknown",
        loc: 1,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
      { path: "c.ts", layer: "ui", loc: 1, outgoingImports: 0, incomingDependents: 0, tags: [] },
    ];
    const report = makeReport({
      files,
      summary: { fileCount: 3, edgeCount: 0, responsibilityFindings: 0, boundaryViolations: 0 },
    });
    expect(computeAgentMetrics(report, true).boundaryConfidence).toBe("low");
  });

  it("returns confidence disabled when rules not provided", () => {
    const report = makeReport();
    expect(computeAgentMetrics(report, false).boundaryConfidence).toBe("disabled");
  });
});

describe("determineNextActionKind", () => {
  it("returns draft_boundary_rules when confidence is disabled", () => {
    const metrics = {
      filesScanned: 0,
      edgesFound: 0,
      responsibilityFindings: 0,
      boundaryViolations: 0,
      classifiedFiles: 0,
      unknownFiles: 0,
      unknownRatio: 0,
      boundaryConfidence: "disabled" as const,
    };
    expect(determineNextActionKind(metrics)).toBe("draft_boundary_rules");
  });

  it("returns refine_boundary_rules when unknownRatio > 0.6", () => {
    const metrics = {
      filesScanned: 0,
      edgesFound: 0,
      responsibilityFindings: 0,
      boundaryViolations: 0,
      classifiedFiles: 0,
      unknownFiles: 0,
      unknownRatio: 0.8,
      boundaryConfidence: "low" as const,
    };
    expect(determineNextActionKind(metrics)).toBe("refine_boundary_rules");
  });

  it("returns review_findings when findings exist", () => {
    const metrics = {
      filesScanned: 0,
      edgesFound: 0,
      responsibilityFindings: 3,
      boundaryViolations: 0,
      classifiedFiles: 0,
      unknownFiles: 0,
      unknownRatio: 0,
      boundaryConfidence: "high" as const,
    };
    expect(determineNextActionKind(metrics)).toBe("review_findings");
  });

  it("returns complete_scan when no issues detected", () => {
    const metrics = {
      filesScanned: 0,
      edgesFound: 0,
      responsibilityFindings: 0,
      boundaryViolations: 0,
      classifiedFiles: 0,
      unknownFiles: 0,
      unknownRatio: 0,
      boundaryConfidence: "high" as const,
    };
    expect(determineNextActionKind(metrics)).toBe("complete_scan");
  });
});

describe("buildNextActionReason", () => {
  it("describes draft rules reason", () => {
    const metrics = {
      filesScanned: 0,
      edgesFound: 0,
      responsibilityFindings: 0,
      boundaryViolations: 0,
      classifiedFiles: 0,
      unknownFiles: 0,
      unknownRatio: 0,
      boundaryConfidence: "disabled" as const,
    };
    expect(buildNextActionReason("draft_boundary_rules", metrics)).toContain("No boundary rules");
  });

  it("describes refine rules reason", () => {
    const metrics = {
      filesScanned: 0,
      edgesFound: 0,
      responsibilityFindings: 0,
      boundaryViolations: 0,
      classifiedFiles: 0,
      unknownFiles: 0,
      unknownRatio: 0.8,
      boundaryConfidence: "low" as const,
    };
    expect(buildNextActionReason("refine_boundary_rules", metrics)).toContain("low");
  });

  it("describes review findings reason", () => {
    const metrics = {
      filesScanned: 0,
      edgesFound: 0,
      responsibilityFindings: 3,
      boundaryViolations: 1,
      classifiedFiles: 0,
      unknownFiles: 0,
      unknownRatio: 0,
      boundaryConfidence: "high" as const,
    };
    expect(buildNextActionReason("review_findings", metrics)).toContain("3");
    expect(buildNextActionReason("review_findings", metrics)).toContain("1");
  });
});

describe("buildDoneWhen", () => {
  it("returns doneWhen for draft_boundary_rules", () => {
    const conditions = buildDoneWhen("draft_boundary_rules");
    expect(conditions.length).toBeGreaterThan(0);
  });

  it("returns doneWhen for complete_scan", () => {
    const conditions = buildDoneWhen("complete_scan");
    expect(conditions).toContain("no further action required");
  });
});

describe("buildInstructions", () => {
  it("includes review instructions for review_findings", () => {
    const instructions = buildInstructions("review_findings");
    expect(instructions.some((i) => i.includes("Review"))).toBe(true);
  });
});

describe("buildVerificationCommand", () => {
  it("includes target and no-code-changes", () => {
    const cmd = buildVerificationCommand(".", undefined);
    expect(cmd).toContain("--target .");
    expect(cmd).toContain("--no-code-changes");
  });

  it("includes rules flag when provided", () => {
    const cmd = buildVerificationCommand(".", "rules.yaml");
    expect(cmd).toContain("--rules rules.yaml");
  });

  it("includes --out when outDir is provided", () => {
    const cmd = buildVerificationCommand(".", undefined, "reports/my-out");
    expect(cmd).toContain("--out reports/my-out");
  });

  it("omits --out when outDir is not provided", () => {
    const cmd = buildVerificationCommand(".", undefined);
    expect(cmd).not.toContain("--out");
  });
});

describe("buildOutputFiles", () => {
  it("draft_boundary_rules returns generated yaml path", () => {
    const files = buildOutputFiles("draft_boundary_rules", "/out");
    expect(files).toEqual(["/out/boundaryscope.generated.yaml"]);
  });

  it("refine_boundary_rules with rulesPath returns the path", () => {
    const files = buildOutputFiles("refine_boundary_rules", "/out", "rules.yaml");
    expect(files).toEqual(["rules.yaml"]);
  });

  it("refine_boundary_rules without rulesPath returns generated yaml", () => {
    const files = buildOutputFiles("refine_boundary_rules", "/out");
    expect(files).toEqual(["/out/boundaryscope.generated.yaml"]);
  });

  it("review_findings returns finding-decisions path", () => {
    const files = buildOutputFiles("review_findings", "/out");
    expect(files).toEqual(["/out/finding-decisions.md"]);
  });

  it("complete_scan returns empty array", () => {
    const files = buildOutputFiles("complete_scan", "/out");
    expect(files).toEqual([]);
  });
});

describe("buildArtifacts", () => {
  it("draft_boundary_rules returns create artifact for generated yaml", () => {
    const artifacts = buildArtifacts("draft_boundary_rules", "/out");
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]!.path).toBe("/out/boundaryscope.generated.yaml");
    expect(artifacts[0]!.operation).toBe("create");
    expect(artifacts[0]!.purpose).toContain("draft");
  });

  it("refine_boundary_rules with rulesPath returns modify artifact", () => {
    const artifacts = buildArtifacts("refine_boundary_rules", "/out", "rules.yaml");
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]!.path).toBe("rules.yaml");
    expect(artifacts[0]!.operation).toBe("modify");
    expect(artifacts[0]!.purpose).toContain("refine");
  });

  it("refine_boundary_rules without rulesPath returns create artifact", () => {
    const artifacts = buildArtifacts("refine_boundary_rules", "/out");
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]!.path).toBe("/out/boundaryscope.generated.yaml");
    expect(artifacts[0]!.operation).toBe("create");
  });

  it("review_findings returns create artifact for finding-decisions", () => {
    const artifacts = buildArtifacts("review_findings", "/out");
    expect(artifacts).toHaveLength(1);
    expect(artifacts[0]!.path).toBe("/out/finding-decisions.md");
    expect(artifacts[0]!.operation).toBe("create");
  });

  it("complete_scan returns empty array", () => {
    const artifacts = buildArtifacts("complete_scan", "/out");
    expect(artifacts).toEqual([]);
  });
});

describe("buildNextActionContext", () => {
  it("includes targetDirectory, rulesFile, and outDir", () => {
    const ctx = buildNextActionContext("tests/fixtures", "rules.yaml", "/out");
    expect(ctx.targetDirectory).toBe("tests/fixtures");
    expect(ctx.rulesFile).toBe("rules.yaml");
    expect(ctx.outDir).toBe("/out");
  });

  it("sets rulesFile to null when no rules are provided", () => {
    const ctx = buildNextActionContext("tests/fixtures", undefined, "/out");
    expect(ctx.rulesFile).toBeNull();
  });
});

describe("buildSafetyScope", () => {
  it("allows rule file changes for draft_boundary_rules", () => {
    const safety = buildSafetyScope("draft_boundary_rules", true);
    expect(safety.noApplicationSourceChanges).toBe(true);
    expect(safety.allowRuleFileChanges).toBe(true);
    expect(safety.allowReportFileChanges).toBe(true);
    expect(safety.commitAllowed).toBe(false);
    expect(safety.pushAllowed).toBe(false);
    expect(safety.pullRequestAllowed).toBe(false);
  });

  it("allows rule file changes for refine_boundary_rules", () => {
    const safety = buildSafetyScope("refine_boundary_rules", true);
    expect(safety.allowRuleFileChanges).toBe(true);
  });

  it("disallows rule file changes for review_findings", () => {
    const safety = buildSafetyScope("review_findings", true);
    expect(safety.allowRuleFileChanges).toBe(false);
  });

  it("disallows rule file changes for complete_scan", () => {
    const safety = buildSafetyScope("complete_scan", true);
    expect(safety.allowRuleFileChanges).toBe(false);
  });
});

describe("buildForbiddenActions", () => {
  it("lists forbidden actions", () => {
    const forbidden = buildForbiddenActions();
    expect(forbidden.length).toBeGreaterThan(0);
    expect(forbidden.some((f) => f.includes("Do not commit"))).toBe(true);
    expect(forbidden.some((f) => f.includes("Do not push"))).toBe(true);
    expect(forbidden.some((f) => f.includes("Do not create a pull request"))).toBe(true);
  });
});

describe("renderAgentState", () => {
  it("produces valid JSON", () => {
    const state = {
      schemaVersion: 1,
      target: ".",
      mode: "agent-run" as const,
      status: "complete" as const,
      steps: [{ name: "scan", status: "done" as const }],
      metrics: {
        filesScanned: 0,
        edgesFound: 0,
        responsibilityFindings: 0,
        boundaryViolations: 0,
        classifiedFiles: 0,
        unknownFiles: 0,
        unknownRatio: 0,
        boundaryConfidence: "high" as const,
      },
      nextAction: { kind: "complete_scan" as const, file: "next-action.json" },
      safety: {
        noApplicationSourceChanges: true,
        allowRuleFileChanges: false,
        allowReportFileChanges: true,
        commitAllowed: false,
        pushAllowed: false,
        pullRequestAllowed: false,
      },
    };
    const json = renderAgentState(state);
    const parsed = JSON.parse(json);
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.metrics.boundaryConfidence).toBe("high");
  });
});

describe("renderNextAction", () => {
  it("produces valid JSON", () => {
    const action = {
      schemaVersion: 1,
      action: "review_findings" as const,
      reason: "test",
      inputFiles: ["report.json"],
      outputFiles: ["agent-state.json"],
      artifacts: [
        {
          path: "/out/finding-decisions.md",
          operation: "create" as const,
          purpose: "document review decisions",
        },
      ],
      context: {
        targetDirectory: ".",
        rulesFile: null,
        outDir: "/out",
      },
      safety: {
        noApplicationSourceChanges: true,
        allowRuleFileChanges: false,
        allowReportFileChanges: true,
        commitAllowed: false,
        pushAllowed: false,
        pullRequestAllowed: false,
      },
      instructions: ["Review findings."],
      verificationCommand: "npm run agent",
      doneWhen: ["done"],
      forbidden: ["Do not commit."],
    };
    const json = renderNextAction(action);
    const parsed = JSON.parse(json);
    expect(parsed.action).toBe("review_findings");
    expect(parsed.artifacts).toHaveLength(1);
    expect(parsed.artifacts[0]!.operation).toBe("create");
    expect(parsed.context.targetDirectory).toBe(".");
    expect(parsed.context.rulesFile).toBeNull();
    expect(parsed.context.outDir).toBe("/out");
  });
});

describe("renderAgentSummary", () => {
  it("includes key sections", () => {
    const state = {
      schemaVersion: 1,
      target: ".",
      mode: "agent-run" as const,
      status: "has_findings" as const,
      steps: [{ name: "scan", status: "done" as const }],
      metrics: {
        filesScanned: 5,
        edgesFound: 3,
        responsibilityFindings: 1,
        boundaryViolations: 2,
        classifiedFiles: 3,
        unknownFiles: 2,
        unknownRatio: 0.4,
        boundaryConfidence: "medium" as const,
      },
      nextAction: { kind: "review_findings" as const, file: "next-action.json" },
      safety: {
        noApplicationSourceChanges: true,
        allowRuleFileChanges: false,
        allowReportFileChanges: true,
        commitAllowed: false,
        pushAllowed: false,
        pullRequestAllowed: false,
      },
    };
    const action = {
      schemaVersion: 1,
      action: "review_findings" as const,
      reason: "Findings detected.",
      inputFiles: [],
      outputFiles: [],
      artifacts: [],
      context: {
        targetDirectory: ".",
        rulesFile: null,
        outDir: "reports/boundary-scope",
      },
      safety: {
        noApplicationSourceChanges: true,
        allowRuleFileChanges: false,
        allowReportFileChanges: true,
        commitAllowed: false,
        pushAllowed: false,
        pullRequestAllowed: false,
      },
      instructions: ["Review findings."],
      verificationCommand: "npm run agent",
      doneWhen: ["done"],
      forbidden: [],
    };
    const md = renderAgentSummary(state, action);
    expect(md).toContain("BoundaryScope Agent Summary");
    expect(md).toContain("Status");
    expect(md).toContain("Reliability");
    expect(md).toContain("Key Findings");
    expect(md).toContain("Next Action for AI Agent");
    expect(md).toContain("Human Review Needed");
    expect(md).toContain("review_findings");
  });
});
