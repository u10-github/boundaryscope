import { describe, expect, it } from "vitest";
import {
  analyzeBoundaryViolations,
  analyzeResponsibilityConcentration,
} from "../packages/core/src/index.js";
import type { BoundaryRules, DependencyEdge, FileNode } from "../packages/core/src/index.js";

describe("analyzeResponsibilityConcentration", () => {
  it("flags files with many mixed responsibilities", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/App.tsx",
        layer: "ui",
        loc: 620,
        outgoingImports: 30,
        incomingDependents: 1,
        tags: ["ui", "routing", "persistence", "notification", "mapping"],
      },
    ];

    const findings = analyzeResponsibilityConcentration(files);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.severity).toBe("error");
    expect(findings[0]?.suggestedFirstStep).toContain("persistence");
  });

  it("does not flag small focused files", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/components/Button.tsx",
        layer: "ui",
        loc: 40,
        outgoingImports: 1,
        incomingDependents: 3,
        tags: ["ui", "style"],
      },
    ];

    expect(analyzeResponsibilityConcentration(files)).toHaveLength(0);
  });

  it("populates confidence, evidenceStrength, falsePositiveRisk, whyNow for high-confidence findings", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/App.tsx",
        layer: "ui",
        loc: 620,
        outgoingImports: 30,
        incomingDependents: 1,
        tags: ["ui", "routing", "persistence", "notification", "mapping"],
      },
    ];

    const findings = analyzeResponsibilityConcentration(files);

    expect(findings).toHaveLength(1);
    const f = findings[0]!;
    expect(f.confidence).toBe("high");
    expect(f.evidenceStrength).toBe("function-call");
    expect(f.falsePositiveRisk).toBe("low");
    expect(f.whyNow.length).toBeGreaterThanOrEqual(1);
    expect(f.whyNow).toEqual(
      expect.arrayContaining([expect.stringContaining("future persistence")]),
    );
  });

  it("populates moderate confidence fields for medium-score findings", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/moderate.ts",
        layer: "ui",
        loc: 350,
        outgoingImports: 14,
        incomingDependents: 1,
        tags: ["ui", "routing", "state", "transport"],
      },
    ];

    const findings = analyzeResponsibilityConcentration(files);

    expect(findings).toHaveLength(1);
    const f = findings[0]!;
    expect(f.confidence).toBe("medium");
    expect(f.falsePositiveRisk).toBe("medium");
  });

  it("includes whyNow for ui+transport files", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/api-page.tsx",
        layer: "ui",
        loc: 500,
        outgoingImports: 20,
        incomingDependents: 1,
        tags: ["ui", "routing", "transport", "state"],
      },
    ];

    const findings = analyzeResponsibilityConcentration(files);
    expect(findings).toHaveLength(1);
    expect(findings[0]!.whyNow).toEqual(
      expect.arrayContaining([expect.stringContaining("API logic")]),
    );
  });
});

describe("analyzeBoundaryViolations", () => {
  it("flags imports outside allowed layer rules", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/pages/SearchPage.tsx",
        layer: "ui",
        loc: 120,
        outgoingImports: 1,
        incomingDependents: 0,
        tags: ["ui"],
      },
      {
        path: "apps/app/src/features/search/storage/localStorage.ts",
        layer: "adapter",
        loc: 80,
        outgoingImports: 0,
        incomingDependents: 1,
        tags: ["persistence"],
      },
    ];
    const edges: DependencyEdge[] = [
      {
        from: "apps/app/src/pages/SearchPage.tsx",
        to: "apps/app/src/features/search/storage/localStorage.ts",
        kind: "static-import",
      },
    ];
    const rules: BoundaryRules = {
      layers: [
        { layer: "ui", paths: [], canImport: ["usecase", "domain", "shared"] },
        { layer: "adapter", paths: [], canImport: ["domain", "shared"] },
      ],
    };

    const findings = analyzeBoundaryViolations(files, edges, rules);

    expect(findings).toHaveLength(1);
    expect(findings[0]?.rule).toBe("ui-must-not-import-adapter");
  });

  it("populates confidence, evidenceStrength, falsePositiveRisk, whyNow for boundary violations", () => {
    const files: FileNode[] = [
      {
        path: "apps/app/src/pages/SearchPage.tsx",
        layer: "ui",
        loc: 120,
        outgoingImports: 1,
        incomingDependents: 0,
        tags: ["ui"],
      },
      {
        path: "apps/app/src/features/search/storage/localStorage.ts",
        layer: "adapter",
        loc: 80,
        outgoingImports: 0,
        incomingDependents: 1,
        tags: ["persistence"],
      },
    ];
    const edges: DependencyEdge[] = [
      {
        from: "apps/app/src/pages/SearchPage.tsx",
        to: "apps/app/src/features/search/storage/localStorage.ts",
        kind: "static-import",
      },
    ];
    const rules: BoundaryRules = {
      layers: [
        { layer: "ui", paths: [], canImport: ["usecase", "domain", "shared"] },
        { layer: "adapter", paths: [], canImport: ["domain", "shared"] },
      ],
    };

    const findings = analyzeBoundaryViolations(files, edges, rules);

    expect(findings).toHaveLength(1);
    const f = findings[0]!;
    expect(f.confidence).toBe("high");
    expect(f.evidenceStrength).toBe("direct-import");
    expect(f.falsePositiveRisk).toBe("low");
    expect(f.whyNow).toEqual(
      expect.arrayContaining([expect.stringContaining("attract more violations")]),
    );
  });
});
