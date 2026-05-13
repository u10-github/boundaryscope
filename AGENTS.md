# BoundaryScope AGENTS.md

## Read First

- This repository follows the user's global `.codex` rules as the higher-level operating policy.
- Keep `README.md`, `TODO.md`, and this file aligned when project direction changes.
- The MVP is intentionally narrow: detect responsibility concentration and dependency boundary violations for local TypeScript/React projects.

## Mission

BoundaryScope helps humans and AI detect architectural drift early, especially responsibility concentration and dependency boundary violations, so codebases can be fixed before they break.

## Project Map

| Directory           | Responsibility                                  | Must Not Contain                                                 |
| ------------------- | ----------------------------------------------- | ---------------------------------------------------------------- |
| `apps/cli/`         | CLI orchestration and argument parsing          | analysis rules, sensor-specific logic beyond orchestration       |
| `packages/core/`    | Pure domain model and analyzers                 | dependency-cruiser, ts-morph, YAML parsing, file system, UI      |
| `packages/sensors/` | Convert file-system/tool facts into core models | risk policy, report rendering, project-specific rules            |
| `packages/rules/`   | Rule schema loading and layer matching          | sensor execution, report rendering, business logic outside rules |
| `packages/report/`  | JSON/Markdown report assembly                   | sensor execution, project-specific scanning decisions            |
| `tests/`            | Unit tests for core/rules/report behavior       | production-only code                                             |
| `reports/`          | Generated local reports, ignored by git         | source of truth                                                  |

## Dependency Rules

- `packages/core` must remain pure and sensor-agnostic.
- `packages/sensors` may depend on `packages/core`.
- `packages/rules` may depend on `packages/core`.
- `packages/report` may depend on `packages/core`.
- `apps/cli` may depend on all packages as orchestration.
- UI/report code must not reimplement analyzer decisions.
- NextRound-specific assumptions belong in YAML rules or examples, not in `packages/core`.

## MVP Scope

Do:

- scan TypeScript/TSX source files locally;
- compute LOC, incoming/outgoing dependencies, rough responsibility tags;
- load layer rules from YAML;
- detect responsibility concentration;
- detect boundary violations;
- generate `report.json` and `report.md`.

Do not do in MVP:

- LLM API integration;
- AI semantic analysis as primary detector;
- auto-refactoring;
- hosted service;
- VS Code extension;
- full dependency graph UI;
- multi-language support.

## Verification

Run before reporting completion when possible:

```bash
npm run typecheck
npm run test
```

If dependencies are unavailable, state that verification was not run and why.

## Safety

- Do not send scanned source code to external services.
- Do not collect secrets or environment variables.
- Generated reports should avoid including file contents; include paths, metrics, tags, findings, and suggested prompts only.
