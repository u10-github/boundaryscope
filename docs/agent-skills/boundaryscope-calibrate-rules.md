# Agent Skill: BoundaryScope Calibrate Rules

## When to use

You ran triage and the results show low confidence, high unknown ratio, or misclassified files. You need to create or tune the YAML rule file so that BoundaryScope accurately reflects the project's intended architecture.

## Goal

Generate an initial or improved `boundaryscope.config.yaml` that correctly classifies the project's directory layers and their allowed dependency directions.

## Default safety

You may generate, modify, and promote rule files. Do not modify source code.

## Steps

### 1. Run without rules

```bash
node <path-to-boundaryscope>/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --no-code-changes
```

### 2. Read next-action and draft rules

Read `reports/boundary-scope/next-action.json`. The `action` will be `draft_boundary_rules` with instructions to create an initial rules file.

Create `reports/boundary-scope/boundaryscope.generated.yaml` based on the project's directory structure and the unclassified scan results.

### 3. Tune the drafted rules

Edit the drafted YAML to fix misclassifications. Common adjustments:

- Add missing directory patterns.
- Fix dependency directions that contradict the intended architecture.
- Remove layers that are not meaningful for this project.

### 4. Re-run with tuned rules

```bash
node <path-to-boundaryscope>/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules reports/boundary-scope/boundaryscope.generated.yaml \
  --no-code-changes
```

### 5. Promote rules

If the re-scan produces reasonable results, copy the rules to a stable location:

```bash
cp reports/boundary-scope/boundaryscope.generated.yaml boundaryscope.config.yaml
```

## What you may change

- The generated rule file (`.codex/generated/boundaryscope.generated.yaml` or `reports/boundary-scope/boundaryscope.generated.yaml`).
- The promoted project rule file (`boundaryscope.config.yaml`).

## What you must not change

- Source code.
- BoundaryScope's built-in rules under `packages/rules/rules/`.

## Stop conditions

- `unknownRatio` is below 0.1.
- `boundaryConfidence` is `high`.
- The generated rules accurately reflect the project's architecture.

## Output format

```text
## Rule Calibration Summary

Before: <unknownRatio> unknown, <boundaryConfidence> confidence
After: <unknownRatio> unknown, <boundaryConfidence> confidence

### Layers defined
- <layer>: <pattern>

### Key adjustments
- <adjustment description>

### Result
<success | needs-more-work>
```
