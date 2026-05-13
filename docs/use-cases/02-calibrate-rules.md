# Use Case: Calibrate Rules

## When to use

- First time setting up BoundaryScope for a target project.
- After running triage and finding low `boundaryConfidence` or high `unknownRatio`.
- When project directory structure has changed significantly.
- When the existing rules produce too many false positives or false negatives.

## Goal

Generate or refine YAML layer rules so that BoundaryScope can accurately classify files into layers and detect meaningful boundary violations.

## What BoundaryScope should run

### Phase 1: Scan without rules

```bash
npm run agent -- --target <project-dir> --no-code-changes
```

This produces unclassified dependency information.

### Phase 2: Draft initial rules (AI action)

Read `reports/boundary-scope/next-action.json`. The `action` field will be `draft_boundary_rules`, indicating that the AI should create an initial rules file.

Based on the project directory structure and the unclassified scan results, create a YAML rules file at `reports/boundary-scope/boundaryscope.generated.yaml`.

### Phase 3: Re-run with drafted rules

```bash
npm run agent -- --target <project-dir> --rules reports/boundary-scope/boundaryscope.generated.yaml --no-code-changes
```

### Phase 4: Promote to project config

If the results are reasonable, promote the drafted rules to the project config:

```bash
cp reports/boundary-scope/boundaryscope.generated.yaml boundaryscope.config.yaml
```

## What the AI should inspect

- The generated `boundaryscope.generated.yaml`: does it match the project's actual directory structure?
- Layer names: are they meaningful for this project?
- Dependency rules between layers: do they reflect the intended architecture?
- `unknownRatio` before and after: did classification improve?
- `boundaryConfidence` before and after: did accuracy improve?

## What the AI may change

- The generated rule file (tuning layer patterns and dependency rules).
- The promoted project rule file (`boundaryscope.config.yaml` or similar).
- Report output files (they are generated artifacts).

## What the AI must not change

- Source code in the target project.
- BoundaryScope's built-in rule files under `packages/rules/rules/`.

## Stop conditions

- `unknownRatio` is acceptably low (e.g., <= 0.2).
- `boundaryConfidence` is `high`.
- The generated rules reflect the project's actual intended architecture.
- False positives are minimal.

## Expected output

1. A YAML rule file that accurately classifies the project's layers.
2. A re-scan report showing improved classification metrics.
3. A summary of what changed from the initial scan.
