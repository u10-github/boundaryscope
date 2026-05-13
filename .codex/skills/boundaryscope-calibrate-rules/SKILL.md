---
name: boundaryscope-calibrate-rules
description: Generate or tune YAML layer rules so BoundaryScope accurately classifies project layers.
---

# BoundaryScope Calibrate Rules

## When to use

You ran triage and the results show low confidence, high unknown ratio, or misclassified files. You need to create or tune the YAML rule file.

## Goal

Generate or improve `boundaryscope.config.yaml` to accurately classify the project's directory layers and dependency directions.

## Default safety

You may generate, modify, and promote rule files. Do not modify source code.

## Required files to read

- `reports/boundary-scope/agent-state.json` (before and after)
- `reports/boundary-scope/boundaryscope.generated.yaml`
- Project directory structure (to verify layer patterns)

## Commands to run

### Scan without rules

```bash
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --no-code-changes
```

### Draft initial rules (AI action)

Read `reports/boundary-scope/next-action.json`. The `action` will be `draft_boundary_rules`. Create an initial YAML rules file at `reports/boundary-scope/boundaryscope.generated.yaml` based on the project's directory structure.

### Re-scan with drafted/tuned rules

```bash
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules reports/boundary-scope/boundaryscope.generated.yaml \
  --no-code-changes
```

### Promote rules to project config

```bash
cp reports/boundary-scope/boundaryscope.generated.yaml boundaryscope.config.yaml
```

## How to interpret output

- Compare `unknownRatio` and `boundaryConfidence` between runs.
- Check that layer names match project conventions.
- Verify dependency rules reflect the intended architecture.

## What may be changed

- Drafted rule file (`reports/boundary-scope/boundaryscope.generated.yaml`).
- Promoted project rule file (`boundaryscope.config.yaml`).

## What must not be changed

- Source code.
- BoundaryScope's built-in rules under `packages/rules/rules/`.

## Stop conditions

- `unknownRatio` < 0.1, `boundaryConfidence` is `high`.
- Rules accurately reflect the project's architecture.
- False positives are minimal.

## Output format

```
Before: <unknownRatio> unknown, <boundaryConfidence> confidence
After: <unknownRatio> unknown, <boundaryConfidence> confidence
Layers: <list>
Key adjustments: <description>
Result: <success | needs-more-work>
```
