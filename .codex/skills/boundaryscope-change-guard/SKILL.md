---
name: boundaryscope-change-guard
description: After implementation, verify that the change did not introduce architectural risks.
---

# BoundaryScope Change Guard

## When to use

After implementing a feature, fixing a bug, or performing a refactor. You need to verify that the change did not introduce new architectural risks.

## Goal

Compare BoundaryScope results before and after a code change. Confirm risk did not increase, or document new risks.

## Default safety

Do not modify any source code. This skill is read-only.

## Required files to read

- `reports/boundary-scope/agent-state.json`
- `reports/boundary-scope/report.md` (Executive Diagnosis, changed files findings)
- Previous scan results (if available in `reports/boundary-scope/`)

## Commands to run

```bash
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules <rules-file> \
  --no-code-changes
```

## How to interpret output

- Check findings specifically for the files you changed.
- Compare finding counts and severity with the previous scan.
- Look at Executive Diagnosis for overall risk direction.
- Check Cross-Layer Dependency Matrix for new suspicious directions.

## What may be changed

Nothing.

## What must not be changed

- Source code.
- Rule files.
- Configuration files.

## Stop conditions

- Changed files have no new or worsened findings.
- Any new findings are documented with reasons.
- Human has been informed.

## Output format

```
Files changed: <n>
New findings: <n>
Worsened findings: <n>
Improved findings: <n>
Verdict: <safe | caution | blocked>
Details:
- <file>: <before> → <after>
```
