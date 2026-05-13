import { describe, expect, it } from "vitest";
import { scanFiles } from "../packages/sensors/src/index.js";
import { buildReport, renderMarkdown } from "../packages/report/src/index.js";
import { parseRules } from "../packages/rules/src/index.js";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const FIXTURE_ROOT = resolve(fileURLToPath(import.meta.url), "..", "fixtures/nextround-like");

const RULES = parseRules({
  layers: {
    ui: {
      paths: ["apps/**/src/pages/**", "apps/**/src/components/**"],
      can_import: ["usecase", "domain", "shared"],
    },
    usecase: {
      paths: ["apps/**/src/features/**/hooks/**"],
      can_import: ["domain", "adapter", "shared"],
    },
    domain: {
      paths: ["apps/**/src/domain/**"],
      can_import: ["shared"],
    },
    adapter: {
      paths: ["apps/**/src/features/**/storage/**", "apps/**/src/features/**/api/**"],
      can_import: ["domain", "shared"],
    },
  },
});

describe("fixture scanner", () => {
  it("returns expected file count", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    expect(scan.files.length).toBeGreaterThanOrEqual(5);
  });

  it("returns expected edges", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    expect(scan.edges.length).toBeGreaterThanOrEqual(2);
  });

  it("scans only fixture files, not real BoundaryScope sources", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const paths = scan.files.map((f) => f.path);
    const hasRealSource = paths.some(
      (p: string) =>
        p.startsWith("apps/cli/") ||
        p.startsWith("packages/core/") ||
        p.startsWith("packages/sensors/") ||
        p.startsWith("packages/report/") ||
        p.startsWith("packages/rules/"),
    );
    expect(hasRealSource).toBe(false);
  });
});

describe("fixture report", () => {
  it("includes responsibility concentration finding", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const responsibilityFindings = report.findings.filter(
      (f) => f.kind === "responsibility-concentration",
    );
    expect(responsibilityFindings.length).toBeGreaterThan(0);
  });

  it("includes boundary violation finding", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const boundaryFindings = report.findings.filter((f) => f.kind === "boundary-violation");
    expect(boundaryFindings.length).toBeGreaterThan(0);
  });

  it("marks boundary violation with ui-adapter rule", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const violation = report.findings.find((f) => f.kind === "boundary-violation");
    expect(violation?.rule).toContain("ui-must-not-import-adapter");
  });

  it("report includes summary stats", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    expect(report.summary.fileCount).toBeGreaterThanOrEqual(5);
    expect(report.summary.edgeCount).toBeGreaterThanOrEqual(2);
  });
});

describe("fixture markdown", () => {
  it("contains suggested first step", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("Suggested first step");
  });

  it("contains expected sections", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("## Classification Coverage");
    expect(md).toContain("## Responsibility Hotspots");
    expect(md).toContain("## Boundary Findings");
  });

  it("contains per-finding confidence, evidence strength, false positive risk, and why now", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("- Confidence:");
    expect(md).toContain("- Evidence strength:");
    expect(md).toContain("- False positive risk:");
    expect(md).toContain("- Why now:");
  });

  it("contains AI refactor prompts", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("## AI Refactor Prompts");
    expect(md).toContain("Please refactor");
    expect(md).toContain("npm run typecheck");
    expect(md).toContain("npm run test");
  });

  it("detects supplementary string-based persistence tag (caches.)", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const cacheFile = scan.files.find((f) => f.path.includes("cacheStorage"));
    expect(cacheFile?.tags).toContain("persistence");
  });

  it("detects supplementary string-based transport tag (ky.)", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const kyFile = scan.files.find((f) => f.path.includes("searchApi"));
    expect(kyFile?.tags).toContain("transport");
  });
});

describe("fixture diagnosis", () => {
  it("report includes Executive Diagnosis section", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("## Executive Diagnosis");
    expect(md).toContain("Overall status");
    expect(md).toContain("Boundary guard strength");
    expect(md).toContain("First safe action");
  });

  it("report includes Cross-layer Dependency Matrix", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("## Cross-layer Dependency Matrix");
    expect(md).toContain("ui |");
    expect(md).toContain("domain |");
  });

  it("report includes Suspicious Dependency Directions", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("## Suspicious Dependency Directions");
  });

  it("report includes Top Refactor Candidates", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("## Top Refactor Candidates");
    expect(md).toContain("Safe first move");
    expect(md).toContain("What not to change yet");
  });

  it("report.md includes Boundary Model Review", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report);
    expect(md).toContain("## Boundary Model Review");
  });

  it("report.md includes Architecture Policy section", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report, RULES);
    expect(md).toContain("## Architecture Policy");
    expect(md).toContain("**ui** layer may import");
    expect(md).toContain("**domain** layer may import");
    expect(md).toContain("**adapter** layer may import");
  });

  it("report.md includes Recommended Repair Order when multiple findings exist", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report, RULES);
    expect(md).toContain("## Recommended Repair Order");
    expect(md).toContain("Responsibility concentration");
  });

  it("report.md includes single conservative fix prompt", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    const md = renderMarkdown(report, RULES);
    expect(md).toContain("Single conservative fix");
    expect(md).toContain("(recommended first step)");
    expect(md).toContain("Why address this now:");
  });

  it("report.json includes new diagnosis fields", async () => {
    const scan = await scanFiles(FIXTURE_ROOT, RULES);
    const report = buildReport(scan, RULES);
    expect(report.diagnosis).toBeDefined();
    expect(report.boundaryModelReview).toBeDefined();
    expect(report.layerDependencyMatrix).toBeDefined();
    expect(report.suspiciousDependencies).toBeDefined();
    expect(report.refactorCandidates).toBeDefined();
    expect(report.refactorCandidates!.length).toBeGreaterThan(0);
  });
});
