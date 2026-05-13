#!/usr/bin/env node

import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadRules } from "../../../packages/rules/src/index.js";
import { scanFiles } from "../../../packages/sensors/src/index.js";
import { buildReport, renderMarkdown } from "../../../packages/report/src/index.js";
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
} from "../../../packages/core/src/index.js";
import {
  renderAgentState,
  renderNextAction,
  renderAgentSummary,
} from "../../../packages/report/src/index.js";

const DEFAULT_RULES_PATH = "packages/rules/rules/nextround.rules.yaml";

type CliOptions = {
  command: string;
  target: string;
  rulesPath: string;
  rulesExplicit: boolean;
  outDir: string;
  noCodeChanges: boolean;
};

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));

  if (options.command === "agent") {
    await runAgent(options);
    return;
  }

  if (options.command !== "scan") {
    printUsage();
    process.exitCode = 1;
    return;
  }

  await runScan(options);
}

async function runScan(options: CliOptions): Promise<void> {
  const rules = await loadRules(options.rulesExplicit ? options.rulesPath : DEFAULT_RULES_PATH);
  const scan = await scanFiles(options.target, rules);
  const report = buildReport(scan, rules);
  const markdown = renderMarkdown(report, rules);

  await mkdir(options.outDir, { recursive: true });
  await writeFile(
    join(options.outDir, "report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
    "utf8",
  );
  await writeFile(join(options.outDir, "report.md"), markdown, "utf8");

  console.log(`BoundaryScope report written to ${options.outDir}`);
  console.log(`Findings: ${report.findings.length}`);
}

async function runAgent(options: CliOptions): Promise<void> {
  const rulesPath = options.rulesExplicit ? options.rulesPath : "";
  const rulesProvided = options.rulesExplicit;
  const rules = rulesProvided ? await loadRules(rulesPath) : { layers: [] };
  const scan = await scanFiles(options.target, rules);
  const report = buildReport(scan, rules);
  const markdown = renderMarkdown(report, rules);

  const metrics = computeAgentMetrics(report, rulesProvided);
  const actionKind = determineNextActionKind(metrics);
  const reason = buildNextActionReason(actionKind, metrics);

  const artifacts = buildArtifacts(actionKind, options.outDir, rulesPath);
  const context = buildNextActionContext(options.target, rulesPath, options.outDir);
  const safety = buildSafetyScope(actionKind, options.noCodeChanges);

  const nextAction = {
    schemaVersion: 1,
    action: actionKind,
    reason,
    inputFiles: [join(options.outDir, "report.json"), join(options.outDir, "report.md")],
    outputFiles: buildOutputFiles(actionKind, options.outDir, rulesPath),
    artifacts,
    context,
    safety,
    instructions: buildInstructions(actionKind),
    verificationCommand: buildVerificationCommand(options.target, rulesPath, options.outDir),
    doneWhen: buildDoneWhen(actionKind),
    forbidden: buildForbiddenActions(),
  };

  const agentState = {
    schemaVersion: 1,
    target: options.target,
    mode: "agent-run" as const,
    status:
      actionKind === "complete_scan"
        ? ("complete" as const)
        : actionKind === "draft_boundary_rules" || actionKind === "refine_boundary_rules"
          ? ("needs_rule_refinement" as const)
          : ("has_findings" as const),
    steps: [
      { name: "scan", status: "done" as const },
      { name: "write-report", status: "done" as const },
      { name: "write-next-action", status: "done" as const },
    ],
    metrics,
    nextAction: {
      kind: actionKind,
      file: join(options.outDir, "next-action.json"),
    },
    safety,
  };

  await mkdir(options.outDir, { recursive: true });
  await writeFile(
    join(options.outDir, "report.json"),
    `${JSON.stringify(report, null, 2)}\n`,
    "utf8",
  );
  await writeFile(join(options.outDir, "report.md"), markdown, "utf8");
  await writeFile(join(options.outDir, "agent-state.json"), renderAgentState(agentState), "utf8");
  await writeFile(join(options.outDir, "next-action.json"), renderNextAction(nextAction), "utf8");
  await writeFile(
    join(options.outDir, "agent-summary.md"),
    renderAgentSummary(agentState, nextAction),
    "utf8",
  );

  console.log(`BoundaryScope Agent Mode report written to ${options.outDir}`);
  console.log(`Findings: ${report.findings.length}`);
  console.log(`Boundary confidence: ${metrics.boundaryConfidence}`);
  console.log(`Next action: ${actionKind}`);
}

function parseArgs(args: string[]): CliOptions {
  const [command = "scan", ...rest] = args;
  const optionMap = new Map<string, string>();
  let noCodeChanges = command === "agent";

  for (let index = 0; index < rest.length; index += 1) {
    const key = rest[index];
    if (key === "--no-code-changes") {
      noCodeChanges = true;
      continue;
    }
    if (!key?.startsWith("--")) {
      continue;
    }
    const value = rest[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error(`Missing value for ${key}`);
    }
    optionMap.set(key.slice(2), value);
    index += 1;
  }

  const target = optionMap.get("target") ?? ".";
  const rulesExplicit = optionMap.has("rules");
  const rulesPath = rulesExplicit ? optionMap.get("rules")! : "";

  return {
    command,
    target,
    rulesPath,
    rulesExplicit,
    outDir: optionMap.get("out") ?? "reports/boundary-scope",
    noCodeChanges,
  };
}

function printUsage(): void {
  console.log(
    `Usage:\n  npm run scan -- --target <path> --rules <rules.yaml> --out <reports/boundary-scope>\n` +
      `  npm run agent -- --target <path> --rules <rules.yaml> --out <out> --no-code-changes`,
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
