# Use Case: Change Guard

## When to use

- After an AI coding agent has implemented a feature or fixed a bug.
- Before committing or creating a PR.
- Periodically during long-lived feature branches.

## Goal

Check whether the recent code changes introduced or worsened architectural risks. Detect responsibility concentration and boundary violations introduced by the change.

## What BoundaryScope should run

```bash
npm run agent -- --target <project-dir> --rules <rules-file> --no-code-changes
```

Focus on the diff between the previous scan and the current scan.

## What the AI should inspect

- New or worsened findings related to recently changed files.
- `report.md` sections: Executive Diagnosis, Cross-Layer Dependency Matrix, Top Refactor Candidates.
- Compare with the previous scan (if available):
  - New responsibility concentration findings.
  - New boundary violation findings.
  - Increased severity in existing findings.
- Specifically check files in the `Write Set` of the implementation task.

## What the AI may change

Nothing. Change guard is read-only.

## What the AI must not change

- Source code in the target project.
- Rule files.
- Report files beyond re-running the scan.

## Stop conditions

- Changed files have no new or worsened findings.
- Or: new findings are clearly documented with reasons, and the human is informed.
- Risks are acceptably low or understood.

## Expected output

1. A comparison summary: findings before vs after the change.
2. List of files that improved, worsened, or stayed the same.
3. If new risks were introduced: specific recommendations for mitigation.
4. Overall verdict: "safe to proceed" or "risks introduced: <list>".
