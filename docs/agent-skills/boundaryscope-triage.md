# Agent Skill: BoundaryScope Triage

## When to use

You are working on a project where architecture quality is unknown or suspected to be degrading. You want to run BoundaryScope to get a baseline assessment without making any changes.

## Goal

Run BoundaryScope in agent mode, read the diagnostic output, and summarize the architectural risk for the human developer.

## Default safety

**Do not modify any source code.** This skill is read-only.

## Steps

### 1. Run BoundaryScope agent

```bash
node <path-to-boundaryscope>/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --no-code-changes
```

If the target project has a `package.json` with a `boundaryscope` or `bs` script, prefer:

```bash
npm run boundaryscope -- --target <project-dir> --no-code-changes
```

or

```bash
npm run bs -- --target <project-dir> --no-code-changes
```

If rules exist (e.g., `boundaryscope.config.yaml`), add `--rules boundaryscope.config.yaml`.

### 2. Read the output

Read these files in order:

1. `reports/boundary-scope/agent-state.json` -- reliability metrics
2. `reports/boundary-scope/next-action.json` -- recommended next action
3. `reports/boundary-scope/agent-summary.md` -- concise summary
4. `reports/boundary-scope/report.md` -- full diagnosis

### 3. Identify key findings

- Top 3--5 files with highest responsibility concentration.
- Boundary violations count and worst offenders.
- Cross-layer dependency matrix for suspicious directions.
- Executive Diagnosis for overall risk level.

### 4. Summarize for the human

Provide:

- Overall risk level (low / medium / high).
- Top findings (file path, responsibility tags, violation details).
- Confidence metrics (`filesScanned`, `unknownRatio`, `boundaryConfidence`).
- Recommended next step (calibrate rules, review findings, or proceed).

## What you may change

Nothing.

## What you must not change

- Source code.
- Rule files.
- Configuration files.

## Stop conditions

- Report is generated and readable.
- Key risks are identified.
- Human has been informed.

## Output format

```text
## Triage Summary

Risk level: <low | medium | high>
Confidence: <boundaryConfidence> confidence, <unknownRatio> unknown ratio

### Top responsibility concentration findings
- <file>: <score> (<tags>)

### Boundary violations
<count> violations found across <n> files

### Recommended next step
<calibrate-rules | review-findings | safe-to-proceed>
```
