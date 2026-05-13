# AI Context Handoff

This document is the compact handoff for AI agents working on BoundaryScope.

## Read order

1. `Projectmap.json`
2. `AGENTS.md`
3. `TODO.md`
4. `docs/architecture.md`
5. `docs/adr/`
6. Relevant source files

## Mission

BoundaryScope helps humans and AI detect architectural drift early, especially responsibility concentration and dependency boundary violations, so the codebase can be fixed before it breaks.

The first target user is a non-professional coder using AI to build personal apps. The first real project target is NextRound.

## MVP constraint

The MVP only detects two risks:

1. Responsibility concentration
2. Dependency boundary violations

Do not expand the MVP into a general quality platform.

## Current architecture

BoundaryScope uses Clean Architecture Lite.

- `packages/core` owns pure models and analyzer logic.
- `packages/sensors` reads facts from files/tools and adapts them to core models.
- `packages/rules` loads project-specific layer rules.
- `packages/report` renders findings to local artifacts.
- `apps/cli` orchestrates the workflow.

## Critical dependency rule

`packages/core` must remain pure.

It must not depend on:

- dependency-cruiser
- ts-morph
- ESLint
- YAML
- file system APIs
- React
- NextRound-specific assumptions

## Product principle

```text
Static facts, AI-assisted decisions.
```

BoundaryScope produces deterministic static facts. AI coding tools interpret those facts, decide on next actions, and may edit BoundaryScope config/rules. The tool itself never calls an LLM.

## Agent Mode workflow

The intended primary workflow is:

1. Human or AI runs `npm run agent -- --target . --rules <rules> --no-code-changes`
2. AI reads `reports/boundary-scope/agent-state.json` for scan status and reliability metrics
3. AI reads `reports/boundary-scope/next-action.json` for machine-readable instructions
4. AI follows instructions (refine rules, review findings, re-scan)
5. AI re-runs the verification command from `next-action.json`
6. AI repeats until `doneWhen` conditions are satisfied
7. AI summarizes final result for the human

## Output files

| File               | Reader    | Purpose                            |
| ------------------ | --------- | ---------------------------------- |
| `report.json`      | AI agents | Structured findings                |
| `report.md`        | Humans    | Readable report                    |
| `agent-state.json` | AI agents | Scan status, metrics, safety flags |
| `next-action.json` | AI agents | Next action instructions           |
| `agent-summary.md` | Humans    | Concise summary                    |

## What to optimize for

- Small, reversible changes
- Local-first execution
- Human-readable reports
- **Agent-readable state files** (primary handoff mechanism)
- Clear evidence for each finding
- Avoiding source code leakage in generated reports

## What not to do

- Do not add LLM API integration in MVP.
- Do not add auto-refactoring in MVP.
- Do not add hosted dashboard behavior.
- Do not make CI blocking beyond basic typecheck/test without explicit approval.
- Do not include source file contents in reports by default.
- Do not move NextRound-specific rules into `packages/core`.
- Do not optimize for manual prompt copy-paste as the primary UX.

## Current expected commands

### Scan Mode (existing)

```bash
npm run scan -- --target . --rules packages/rules/rules/nextround.rules.yaml
```

Outputs:

```text
reports/boundary-scope/report.json
reports/boundary-scope/report.md
```

### Agent Mode (new)

```bash
npm run agent -- --target . --rules packages/rules/rules/nextround.rules.yaml --no-code-changes
```

Additional outputs:

```text
reports/boundary-scope/agent-state.json
reports/boundary-scope/next-action.json
reports/boundary-scope/agent-summary.md
```

## Suggested AI workflow

When implementing a task:

1. Identify the intended layer and write set.
2. Check whether the change touches `packages/core`.
3. Keep sensor/tool dependencies out of core.
4. Add or update unit tests for analyzer/rule/report behavior.
5. Run typecheck and tests when possible.
6. Update `TODO.md` and `docs/log/` when project direction changes.

## Good first follow-up tasks

- Implement Agent Mode CLI command (`npm run agent`).
- Add agent-state.json and next-action.json rendering.
- Add reliability metrics calculation.
- Add observe section to scan model.
- Add agent-summary.md rendering.
