# Agent Skill: BoundaryScope Recursive Refactor

## When to use

After triage identified clear refactoring candidates. The human has asked you to improve the architecture. You will perform exactly one small, behavior-preserving refactoring iteration.

## Goal

Select one safe refactoring candidate from the BoundaryScope report, perform the refactoring, run verification, and re-scan to confirm improvement.

## Default safety

- Do one small iteration only.
- Do not change visible behavior.
- Do not change API contracts, persistence schema, auth/session, or data migration.

## Steps

### 1. Run BoundaryScope before refactoring

```bash
node <path-to-boundaryscope>/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules <rules-file> \
  --no-code-changes
```

### 2. Select one candidate

From `report.md`, pick the top refactor candidate that is:

- Well-understood (you can trace all usages).
- Low risk (narrow scope, clear separation boundary).
- Behavior-preserving (extract, move, rename -- no logic changes).

### 3. Perform the refactoring

- Create new files as needed (extracted module, adapter, hook).
- Update imports in consuming files.
- Do not change visible behavior.
- Do not touch unrelated files.

### 4. Verify

```bash
# Run the project's test suite
npm run test

# Or the equivalent verification command
```

### 5. Re-run BoundaryScope

```bash
node <path-to-boundaryscope>/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules <rules-file> \
  --no-code-changes
```

### 6. Compare before and after

Confirm the finding is resolved or reduced. Check that no new findings were introduced.

## What you may change

- The refactored file(s) (minimum needed for one iteration).
- New extracted files.
- Imports in consumer files.
- Tests that need updating.

## What you must not change

- Visible behavior (UI, API responses, persistence format).
- API contracts, persistence schema, auth/session behavior.
- Data migration behavior.
- Files unrelated to the selected candidate.
- More than one candidate per iteration without approval.

## Stop conditions

- Code compiles and tests pass.
- Re-scan shows improvement.
- No new findings were introduced.
- If the finding persists: report why.

## Output format

```text
## Refactor Iteration Report

### Candidate
<file>: <finding type> (score: <n>)

### Change summary
- Extracted <module> from <file>
- Updated imports in <consumer files>

### Verification
- Typecheck: pass
- Tests: <n> passed, <n> failed
- BoundaryScope re-scan: <finding resolved | finding reduced | unchanged>

### Verdict
<success | partial | blocked>

### Next step
<stop | one-more-iteration-needed>
```
