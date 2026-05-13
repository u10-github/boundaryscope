---
name: boundaryscope-triage
description: Run BoundaryScope triage to assess current architecture risk without making changes.
---

# BoundaryScope Triage

## When to use

You are working on a project where architecture quality is unknown. You need to run BoundaryScope to get a baseline assessment without making any code changes.

## Goal

Run BoundaryScope in agent mode, read the diagnostic output, and summarize architectural risk.

## Default safety

Do not modify any source code. This skill is read-only.

## Required files to read

- `reports/boundary-scope/agent-state.json`
- `reports/boundary-scope/next-action.json`
- `reports/boundary-scope/agent-summary.md`
- `reports/boundary-scope/report.md`

## Commands to run

```bash
# If the target project has a boundaryscope npm script:
npm run boundaryscope -- --target <project-dir> --no-code-changes

# Otherwise, point directly to the BoundaryScope checkout:
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --no-code-changes

# With rules file:
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules boundaryscope.config.yaml \
  --no-code-changes
```

## How to interpret output

- `agent-state.json`: check `filesScanned`, `unknownRatio`, `boundaryConfidence`.
- `next-action.json`: read `action` (draft/refine/review/complete) and `description`.
- `report.md`: read Executive Diagnosis, responsibility concentration ranking, boundary violations, cross-layer dependency matrix.
- `agent-summary.md`: concise human-readable overview.

## What may be changed

Nothing.

## What must not be changed

- Source code.
- Rule files.
- Configuration files.

## Stop conditions

- Report is generated and readable.
- Key risks are identified.
- Human has been informed.

## Output format

A concise summary for the human:

```
Risk level: <low | medium | high>
Confidence: <boundaryConfidence> confidence, <unknownRatio> unknown ratio
Top findings: <list of files with scores>
Recommended next step: <calibrate-rules | review-findings | safe-to-proceed>
```
