# Use Case: Triage

## When to use

- First time running BoundaryScope on a target project.
- After a significant amount of code has been added (or AI-generated) without architectural review.
- Before starting a refactoring effort to understand current risk.

## Goal

Understand the current architectural risk profile of the target project without making any source changes.

## What BoundaryScope should run

```bash
npm run agent -- --target <project-dir> --no-code-changes
```

If rules exist:

```bash
npm run agent -- --target <project-dir> --rules <rules-file> --no-code-changes
```

If no rules exist yet, run without `--rules` to get unclassified dependency information.

## What the AI should inspect

- `reports/boundary-scope/agent-state.json`: scan status, reliability metrics (`filesScanned`, `unknownRatio`, `boundaryConfidence`).
- `reports/boundary-scope/next-action.json`: recommended next action.
- `reports/boundary-scope/agent-summary.md`: human-readable summary.
- `reports/boundary-scope/report.md`: full report with responsibility concentration and boundary violations.

Key items to note:

- Files with the highest responsibility scores (top 3--5).
- Boundary violations with direct imports across forbidden directions.
- Confidence level: if `boundaryConfidence` is low, rules may need calibration.
- `unknownRatio`: a high ratio means many files were not classified.

## What the AI may change

Nothing. Triage is read-only.

## What the AI must not change

- Source code in the target project.
- BoundaryScope configuration files in the target project.
- Rule files.

## Stop conditions

- Report is generated and readable.
- Top risks are identified and summarized.
- The next action is clear (e.g., "calibrate rules", "review findings", "nothing urgent").

## Expected output

A summary for the human containing:

1. Overall risk level (low / medium / high).
2. Top 3 files with responsibility concentration concerns.
3. Boundary violation count and worst offenders.
4. Confidence/reliability metrics.
5. Recommended next step.
