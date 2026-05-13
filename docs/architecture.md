# Architecture

BoundaryScope uses Clean Architecture Lite.

## Dependency Direction

```text
apps/cli
  -> packages/sensors
  -> packages/rules
  -> packages/report
  -> packages/core

packages/sensors
  -> packages/core
  -> packages/rules

packages/rules
  -> packages/core

packages/report
  -> packages/core

packages/core
  -> no project-specific code
  -> no sensor/tool code
  -> no UI code
  -> no filesystem code
```

## Core

`packages/core` owns the stable model and pure analyzers:

- `FileNode`
- `DependencyEdge`
- `Layer`
- `ResponsibilityTag`
- `Finding`
- responsibility concentration analysis
- boundary violation analysis

The core must not know dependency-cruiser, ts-morph, ESLint, Git, React, or NextRound.

## Sensors

`packages/sensors` converts facts from a codebase into the core model.

The first MVP sensor is a simple local file scanner:

- collects TypeScript/TSX/JavaScript/JSX files;
- estimates LOC;
- extracts relative imports;
- infers responsibility tags from lightweight static patterns.

Future sensors may include:

- dependency-cruiser JSON adapter;
- ts-morph AST tag scanner;
- ESLint JSON adapter;
- git churn adapter.

## Rules

`packages/rules` loads project-specific layer rules from YAML.

NextRound-specific boundary assumptions belong in YAML, not in the core.

## Reports

`packages/report` renders findings to local artifacts:

- `report.json` — structured findings for AI agents
- `report.md` — human-readable report
- `agent-state.json` — scan status, reliability metrics, safety flags
- `next-action.json` — machine-readable next action instructions
- `agent-summary.md` — concise human summary

The MVP intentionally avoids full dependency graph visualization. Graphs are a secondary feature for later codebase understanding.

## Agent Mode

Agent Mode is a CLI variant (`npm run agent`) that adds agent-readable outputs alongside the standard scan. It applies `--no-code-changes` safety defaults and generates `agent-state.json`, `next-action.json`, and `agent-summary.md` in addition to `report.json` and `report.md`. The core scan and analysis logic is identical; only the output layer differs.

## Safety

BoundaryScope should be local-first.

- Do not send scanned source code to external services.
- Do not include source contents in reports by default.
- Reports should contain paths, metrics, responsibility tags, findings, and suggested first steps.
