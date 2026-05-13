# Agent Skill: BoundaryScope Change Guard

## When to use

After implementing a feature, fixing a bug, or performing a refactor. You want to verify that the change did not introduce new architectural risks.

## Goal

Compare BoundaryScope results before and after a code change. Confirm that risk did not increase, or document new risks if it did.

## Default safety

**Do not modify any source code.** This skill is read-only.

## Steps

### 1. Run BoundaryScope on the changed code

```bash
node <path-to-boundaryscope>/dist/apps/cli/src/main.js agent \
  --target <project-dir> \
  --rules <rules-file> \
  --no-code-changes
```

### 2. Read the report

Focus on:

- Changed files (those in your implementation's `Write Set`).
- New findings or worsened severity in existing findings.
- Executive Diagnosis and Top Refactor Candidates sections.

### 3. Compare with previous state

If a previous scan exists in `reports/boundary-scope/`, compare:

- Number of responsibility concentration findings.
- Number of boundary violations.
- Specific files that changed status.

### 4. Report

Document whether the change introduced, reduced, or did not affect architectural risk.

## What you may change

Nothing.

## What you must not change

- Source code.
- Rule files.
- Configuration files.

## Stop conditions

- Changed files have no new or worsened findings.
- Any new findings are documented with reasons.
- Human has been informed of the result.

## Output format

```text
## Change Guard Report

Files changed: <n>
New findings: <n>
Worsened findings: <n>
Improved findings: <n>

### Risk verdict
<safe | caution | blocked>

### Details
- <file>: <before> → <after> (<reason>)

### Notes
<any observations about the change's architecture impact>
```
