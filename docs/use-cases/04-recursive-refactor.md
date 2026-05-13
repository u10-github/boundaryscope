# Use Case: Recursive Refactor

## When to use

- After triage identified clear refactoring candidates.
- When the human explicitly asks for architectural improvement.
- When you need to reduce responsibility concentration or fix a boundary violation.

## Goal

Perform exactly one small, behavior-preserving refactoring iteration, then verify the result.

## What BoundaryScope should run

### Before refactor

```bash
npm run agent -- --target <project-dir> --rules <rules-file> --no-code-changes
```

### After refactor

```bash
npm run agent -- --target <project-dir> --rules <rules-file> --no-code-changes
```

### Verification

```bash
npm run test
# or the project's equivalent verification command
```

## What the AI should inspect

- Top Refactor Candidates section in `report.md`.
- `reports/boundary-scope/next-action.json` for the recommended next action.
- Executive Diagnosis for cross-layer issues.
- Select exactly **one** candidate that is:
  - Low risk (narrow scope, clear separation).
  - Behavior-preserving (no API contract changes, no schema changes).
  - Well-understood (the AI can trace all usages).

## What the AI may change

- The selected refactor target file(s), limited to the minimum needed for one iteration.
- New files (e.g., extracted module, adapter, hook) as needed for the refactor.
- Imports in files that consume the refactored module.
- Test files that need updating due to the refactor.

## What the AI must not change

- Visible behavior (UI, API responses, persistence format).
- API contracts, persistence schema, auth/session behavior.
- Data migration behavior.
- Files unrelated to the selected refactor candidate.
- More than one refactor candidate per iteration without explicit human approval.

## Stop conditions

- The refactored code compiles and tests pass.
- BoundaryScope re-scan shows the finding is resolved or reduced.
- No new findings were introduced by the refactor.
- If the finding persists: stop and report why it could not be resolved in one iteration.

## Expected output

1. Before and after comparison of the resolved finding.
2. Verification results (typecheck, tests, re-scan).
3. Summary of what changed and why.
4. A clear note if more iterations would be needed to fully resolve the finding.
