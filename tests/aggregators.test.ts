import { describe, expect, it } from "vitest";
import {
  assessBoundaryGuardStrength,
  buildBoundaryModelReview,
  buildExecutiveDiagnosis,
  buildLayerDependencyMatrix,
  buildRefactorCandidates,
  buildSuspiciousDependencies,
} from "../packages/core/src/index.js";
import type {
  BoundaryRules,
  DependencyEdge,
  FileNode,
  Finding,
} from "../packages/core/src/index.js";

describe("buildLayerDependencyMatrix", () => {
  it("builds a zero matrix when there are no edges", () => {
    const files: FileNode[] = [
      {
        path: "ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "domain/model.ts",
        layer: "domain",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const matrix = buildLayerDependencyMatrix(files, []);
    expect(matrix.ui.ui).toBe(0);
    expect(matrix.ui.domain).toBe(0);
  });

  it("counts edges between layers correctly", () => {
    const files: FileNode[] = [
      {
        path: "ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 2,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "domain/model.ts",
        layer: "domain",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 1,
        tags: [],
      },
      {
        path: "shared/util.ts",
        layer: "shared",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 1,
        tags: [],
      },
    ];
    const edges: DependencyEdge[] = [
      { from: "ui/page.tsx", to: "domain/model.ts", kind: "static-import" },
      { from: "ui/page.tsx", to: "shared/util.ts", kind: "static-import" },
    ];
    const matrix = buildLayerDependencyMatrix(files, edges);
    expect(matrix.ui.domain).toBe(1);
    expect(matrix.ui.shared).toBe(1);
    expect(matrix.domain.shared).toBe(0);
  });

  it("skips edges where source or target file is missing", () => {
    const files: FileNode[] = [
      {
        path: "ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 1,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const edges: DependencyEdge[] = [
      { from: "ui/page.tsx", to: "nonexistent/file.ts", kind: "static-import" },
      { from: "missing/file.ts", to: "ui/page.tsx", kind: "static-import" },
    ];
    const matrix = buildLayerDependencyMatrix(files, edges);
    expect(matrix.ui.ui).toBe(0);
  });
});

describe("assessBoundaryGuardStrength", () => {
  it("returns unknown when no rules provided", () => {
    const rules: BoundaryRules = { layers: [] };
    const result = assessBoundaryGuardStrength(rules);
    expect(result.strength).toBe("unknown");
  });

  it("detects permissive rules with broad globs and many canImport entries", () => {
    const rules: BoundaryRules = {
      layers: [
        { layer: "ui", paths: ["apps/**"], canImport: ["usecase", "domain", "adapter", "shared"] },
        { layer: "domain", paths: ["src/**"], canImport: ["shared", "ui", "adapter"] },
      ],
    };
    const result = assessBoundaryGuardStrength(rules);
    expect(result.strength).toBe("permissive");
  });

  it("detects permissive rules with effectively-broad patterns like apps/*/src/**", () => {
    const rules: BoundaryRules = {
      layers: [
        {
          layer: "ui",
          paths: ["apps/NextRound_Ionic/src/**"],
          canImport: ["usecase", "domain", "shared"],
        },
        {
          layer: "infra",
          paths: ["apps/NextRound_Runtime/src/**"],
          canImport: ["domain", "shared"],
        },
        {
          layer: "domain",
          paths: ["src/core/**"],
          canImport: ["shared"],
        },
        {
          layer: "adapter",
          paths: ["src/extensions/**"],
          canImport: ["domain", "shared"],
        },
        {
          layer: "shared",
          paths: ["packages/**"],
          canImport: ["shared"],
        },
      ],
    };
    const result = assessBoundaryGuardStrength(rules);
    // 5 layers, each with 1-2 segment paths → high broad ratio → permissive
    expect(result.strength).toBe("permissive");
  });

  it("returns moderate for rules with specific paths and limited canImport", () => {
    const rules: BoundaryRules = {
      layers: [
        { layer: "ui", paths: ["apps/**/src/pages/**"], canImport: ["usecase", "shared"] },
        { layer: "domain", paths: ["apps/**/src/domain/**"], canImport: ["shared"] },
      ],
    };
    const result = assessBoundaryGuardStrength(rules);
    expect(result.strength).toBe("moderate");
  });
});

describe("buildBoundaryModelReview", () => {
  it("marks model as plausible when rules exist and findings are reasonable", () => {
    const rules: BoundaryRules = {
      layers: [
        { layer: "ui", paths: ["apps/ui/**"], canImport: ["usecase", "shared"] },
        { layer: "domain", paths: ["apps/domain/**"], canImport: ["shared"] },
      ],
    };
    const matrix = buildLayerDependencyMatrix([], []);
    const review = buildBoundaryModelReview(rules, matrix, [], []);
    expect(review.plausible).toBe(true);
  });

  it("flags missing guardrails for layers without rule definitions", () => {
    const rules: BoundaryRules = {
      layers: [{ layer: "ui", paths: ["apps/ui/**"], canImport: ["shared"] }],
    };
    const files: FileNode[] = [
      {
        path: "unknown/layer.ts",
        layer: "unknown",
        loc: 10,
        outgoingImports: 1,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const edges: DependencyEdge[] = [
      { from: "unknown/layer.ts", to: "ui/page.tsx", kind: "static-import" },
    ];
    const matrix = buildLayerDependencyMatrix(files, edges);
    const review = buildBoundaryModelReview(rules, matrix, [], files);
    expect(review.missingGuardrails.length).toBeGreaterThan(0);
  });

  it("warns about classification-oriented rules when all files classified and zero violations", () => {
    const rules: BoundaryRules = {
      layers: [
        { layer: "ui", paths: ["apps/ui/**"], canImport: ["domain", "shared"] },
        { layer: "domain", paths: ["apps/domain/**"], canImport: ["shared"] },
        { layer: "shared", paths: ["packages/shared/**"], canImport: ["shared"] },
      ],
    };
    const files: FileNode[] = [
      {
        path: "apps/ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "apps/domain/model.ts",
        layer: "domain",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const matrix = buildLayerDependencyMatrix(files, []);
    const review = buildBoundaryModelReview(rules, matrix, [], files);
    const hasClassificationWarning = review.humanDecisionsNeeded.some(
      (n) => n.includes("classification") || n.includes("permissive"),
    );
    expect(hasClassificationWarning).toBe(true);
  });
});

describe("buildSuspiciousDependencies", () => {
  it("classifies ui-to-adapter as suspicious", () => {
    const files: FileNode[] = [
      {
        path: "ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 1,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "adapter/db.ts",
        layer: "adapter",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 1,
        tags: [],
      },
    ];
    const edges: DependencyEdge[] = [
      { from: "ui/page.tsx", to: "adapter/db.ts", kind: "static-import" },
    ];
    const matrix = buildLayerDependencyMatrix(files, edges);
    const result = buildSuspiciousDependencies(matrix);
    const uiToAdapter = result.find((d) => d.from === "ui" && d.to === "adapter");
    expect(uiToAdapter?.risk).toBe("suspicious");
    expect(uiToAdapter?.count).toBe(1);
  });

  it("classifies ui-to-infra as risky", () => {
    const files: FileNode[] = [
      {
        path: "ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 1,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "infra/cache.ts",
        layer: "infra",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 1,
        tags: [],
      },
    ];
    const edges: DependencyEdge[] = [
      { from: "ui/page.tsx", to: "infra/cache.ts", kind: "static-import" },
    ];
    const matrix = buildLayerDependencyMatrix(files, edges);
    const result = buildSuspiciousDependencies(matrix);
    const uiToInfra = result.find((d) => d.from === "ui" && d.to === "infra");
    expect(uiToInfra?.risk).toBe("risky");
  });
});

describe("buildRefactorCandidates", () => {
  it("generates candidate from high-LOC multi-tag finding", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/SettingsPage.tsx",
        layer: "ui",
        loc: 2411,
        outgoingImports: 30,
        incomingDependents: 5,
        tags: ["ui", "state", "mapping", "notification", "style"],
      },
    ];
    const findings: Finding[] = [
      {
        kind: "responsibility-concentration",
        severity: "error",
        confidence: "high",
        evidenceStrength: "function-call",
        falsePositiveRisk: "low",
        whyNow: ["Splitting early reduces future merge conflicts."],
        file: "apps/app/src/SettingsPage.tsx",
        message: "apps/app/src/SettingsPage.tsx may be concentrating too many responsibilities.",
        evidence: ["tags: ui, state, mapping, notification, style", "LOC is high: 2411"],
        suggestedFirstStep:
          "Extract persistence access into a usecase hook or adapter while keeping UI behavior unchanged.",
      },
    ];
    const candidates = buildRefactorCandidates(findings, files);
    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.file).toBe("apps/app/src/SettingsPage.tsx");
    expect(candidates[0]?.loc).toBe(2411);
    expect(candidates[0]?.tags).toContain("ui");
    expect(candidates[0]?.doNotChangeYet.length).toBeGreaterThan(0);
    expect(candidates[0]?.suggestedVerification).toBe("npm run verify");
  });

  it("returns empty array when no responsibility findings exist", () => {
    const candidates = buildRefactorCandidates([], []);
    expect(candidates).toHaveLength(0);
  });

  it("limits to top 5 candidates", () => {
    const files: FileNode[] = Array.from({ length: 10 }, (_, i) => ({
      path: `file${i}.ts`,
      layer: "ui" as const,
      loc: 500,
      outgoingImports: 20,
      incomingDependents: 1,
      tags: ["ui", "state", "mapping"],
    }));
    const findings: Finding[] = files.map((f) => ({
      kind: "responsibility-concentration" as const,
      severity: "error" as const,
      confidence: "high" as const,
      evidenceStrength: "function-call" as const,
      falsePositiveRisk: "low" as const,
      whyNow: ["This is a safe early refactor because behavior can be preserved."],
      file: f.path,
      message: `${f.path} may be concentrating too many responsibilities.`,
      evidence: [],
      suggestedFirstStep: "Extract one concern into a smaller module.",
    }));
    const candidates = buildRefactorCandidates(findings, files);
    expect(candidates).toHaveLength(5);
  });
});

describe("buildExecutiveDiagnosis", () => {
  it("reports needs_attention when error findings exist", () => {
    const findings: Finding[] = [
      {
        kind: "responsibility-concentration",
        severity: "error",
        confidence: "high",
        evidenceStrength: "function-call",
        falsePositiveRisk: "low",
        whyNow: ["This is a safe early refactor because behavior can be preserved."],
        file: "large.ts",
        message: "responsibility concentration",
        evidence: [],
        suggestedFirstStep: "Split the file.",
      },
    ];
    const files: FileNode[] = [];
    const rules: BoundaryRules = { layers: [] };
    const matrix = buildLayerDependencyMatrix([], []);
    const guard = assessBoundaryGuardStrength(rules);
    const diagnosis = buildExecutiveDiagnosis(findings, files, rules, matrix, guard);
    expect(diagnosis.overallStatus).toBe("needs_attention");
    expect(diagnosis.firstSafeAction).toBe("Split the file.");
  });

  it("reports healthy when no findings and no risky edges", () => {
    const findings: Finding[] = [];
    const files: FileNode[] = [
      {
        path: "ui/page.tsx",
        layer: "ui",
        loc: 10,
        outgoingImports: 1,
        incomingDependents: 0,
        tags: [],
      },
      {
        path: "domain/model.ts",
        layer: "domain",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 1,
        tags: [],
      },
    ];
    const edges: DependencyEdge[] = [
      { from: "ui/page.tsx", to: "domain/model.ts", kind: "static-import" },
    ];
    const rules: BoundaryRules = {
      layers: [
        { layer: "ui", paths: ["apps/ui/**"], canImport: ["domain", "shared"] },
        { layer: "domain", paths: ["apps/domain/**"], canImport: ["shared"] },
      ],
    };
    const matrix = buildLayerDependencyMatrix(files, edges);
    const guard = assessBoundaryGuardStrength(rules);
    const diagnosis = buildExecutiveDiagnosis(findings, files, rules, matrix, guard);
    expect(diagnosis.overallStatus).toBe("healthy");
  });

  it("sets classificationConfidence to low when guard strength is unknown", () => {
    const findings: Finding[] = [];
    const files: FileNode[] = [];
    const rules: BoundaryRules = { layers: [] };
    const matrix = buildLayerDependencyMatrix([], []);
    const guard = assessBoundaryGuardStrength(rules);
    const diagnosis = buildExecutiveDiagnosis(findings, files, rules, matrix, guard);
    expect(diagnosis.classificationConfidence).toBe("low");
  });

  it("sets classificationConfidence to medium when unknownRatio > 0.2", () => {
    const findings: Finding[] = [];
    const files: FileNode[] = [
      { path: "a.ts", layer: "ui", loc: 10, outgoingImports: 0, incomingDependents: 0, tags: [] },
      {
        path: "b.ts",
        layer: "unknown",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const rules: BoundaryRules = {
      layers: [{ layer: "ui", paths: ["apps/ui/**"], canImport: ["shared"] }],
    };
    const matrix = buildLayerDependencyMatrix(files, []);
    const guard = assessBoundaryGuardStrength(rules);
    const diagnosis = buildExecutiveDiagnosis(findings, files, rules, matrix, guard);
    expect(diagnosis.classificationConfidence).toBe("medium");
  });

  it("sets classificationConfidence to high when unknownRatio <= 0.2", () => {
    const findings: Finding[] = [];
    const files: FileNode[] = [
      { path: "a.ts", layer: "ui", loc: 10, outgoingImports: 0, incomingDependents: 0, tags: [] },
      {
        path: "b.ts",
        layer: "domain",
        loc: 10,
        outgoingImports: 0,
        incomingDependents: 0,
        tags: [],
      },
    ];
    const rules: BoundaryRules = {
      layers: [{ layer: "ui", paths: ["apps/ui/**"], canImport: ["shared"] }],
    };
    const matrix = buildLayerDependencyMatrix(files, []);
    const guard = assessBoundaryGuardStrength(rules);
    const diagnosis = buildExecutiveDiagnosis(findings, files, rules, matrix, guard);
    expect(diagnosis.classificationConfidence).toBe("high");
  });
});
