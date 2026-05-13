---
name: boundaryscope-recursive-refactor
description: Perform one small, behavior-preserving refactoring iteration selected from BoundaryScope diagnostics.
---

# BoundaryScope Recursive Refactor

## When to use

After triage identified clear refactoring candidates. The human has explicitly asked you to improve the architecture. You will perform exactly one small, behavior-preserving refactoring iteration.

## Goal

Select one safe refactoring candidate from the BoundaryScope report, perform the refactoring, verify, and re-scan to confirm improvement.

## Default safety

- One small iteration only.
- Do not change visible behavior.
- Do not change API contracts, persistence schema, auth/session, or data migration.
- Verify and re-scan after refactoring.

## Required files to read

- `reports/boundary-scope/report.md` (Top Refactor Candidates, Executive Diagnosis)
- `reports/boundary-scope/next-action.json`
- Source files of the selected refactor candidate

## Commands to run

### Before refactor

```bash
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules <rules-file> \
  --no-code-changes
```

### Verify after refactor

```bash
# Project's verification command
npm run typecheck
npm run test
```

### Re-scan after refactor

```bash
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules <rules-file> \
  --no-code-changes
```

## How to interpret output

- Before vs after: did the specific finding resolve or reduce?
- Before vs after: did any new findings appear?
- `next-action.json`: does it reflect completion?

## What may be changed

- The selected refactor target file(s), minimum needed.
- New extracted files (module, adapter, hook).
- Imports in consumer files.
- Tests that need updating.

## What must not be changed

- Visible behavior.
- API contracts, persistence schema, auth/session, data migration.
- Files unrelated to the selected candidate.
- More than one candidate without approval.

## Stop conditions

- Code compiles and tests pass.
- Re-scan shows improvement (finding resolved or reduced).
- No new findings introduced.
- If finding persists: report why.

## Output format

```
Candidate: <file> — <finding type> (score: <n>)
Change summary: <what was done>
Verification: typecheck pass, tests pass
Re-scan: <resolved | reduced | unchanged>
Verdict: <success | partial | blocked>
Next: <stop | one-more-iteration-needed>
```
