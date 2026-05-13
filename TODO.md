# TODO

## Current Focus

- Current Task: #70 — Prepare public-ready docs, AI use cases, and initial agent skills
- Status: Implementation complete, awaiting PR

## Issue Priority Order

| Priority | Issue                           | Status      |
| -------: | ------------------------------- | ----------- |
|        1 | #2 Verify initial setup         | Closed      |
|        2 | #9 Runtime baseline             | Closed      |
|        3 | #10 Formatter/linter            | Closed      |
|        4 | #3 Rules schema validation      | Closed      |
|        5 | #7 Fixture tests                | Closed      |
|        6 | #8 AI handoff prompts           | Closed      |
|        7 | #11 Architecture guards         | Closed      |
|        8 | #12 Security automation         | Closed      |
|        9 | #4 Depcruiser sensor            | Closed      |
|       10 | #5 ts-morph sensor              | Closed      |
|       11 | #13 UI stack ADR                | Closed      |
|       12 | #48 Agent Mode safety           | Closed      |
|       13 | #50 Agent Mode schema           | Closed      |
|       14 | #54 Vibe-coded fixture          | Closed      |
|       15 | #56 Clean-arch fixture          | Closed      |
|       16 | #55 Expected value docs         | Closed      |
|       17 | #57 Fixture rules + scans       | Closed      |
|       18 | #65/#66 Per-finding enhancement | Closed      |
|       19 | **#70 Public-ready docs**       | Implemented |

## Active Tasks

### BoundaryScope v0.1: Initial local scanner

- Type: app
- Status: stable_baseline
- Goal: Create a local CLI that detects responsibility concentration and dependency boundary violations for a TypeScript/React codebase.
- Non-Goals:
  - LLM API integration
  - auto-refactoring
  - hosted dashboard
  - full dependency graph visualization
  - multi-language support
- Boundary:
  - Read Set: source files under a user-provided target directory
  - Write Set: `reports/boundary-scope/report.json`, `reports/boundary-scope/report.md`
  - Forbidden: sending source code or reports to external services
  - Human Confirmation: required before publishing, CI blocking beyond basic typecheck/test, or auto-fixing behavior
- Direction:
  - Core must remain sensor-agnostic
  - NextRound-specific assumptions belong in YAML rules
  - CLI orchestrates; analyzers decide; reports render
- Acceptance Criteria:
  - `npm run scan -- --target . --rules packages/rules/rules/nextround.rules.yaml` generates JSON and Markdown reports
  - report includes responsibility risk ranking
  - report includes boundary violation list
  - each finding includes evidence and a suggested first step
  - unit tests cover at least responsibility concentration and boundary violation detection
- Verification:
  - CI configured with `npm run verify` (format:check + lint + typecheck + test)
- Related Issues: #2, #3, #4, #5, #7, #8, #9, #10, #11, #12, #13, #48, #50, #54, #55, #56, #57, #65, #66, #70 (all planned/closed)

## Work Log

- 2026-05-07: Created initial repository direction, mission, target user, MVP scope, and architecture notes.
- 2026-05-07: Added Clean Architecture Lite project structure, local scanner, core analyzers, YAML rules, Markdown/JSON reports, tests, and CI on `setup/initial-project`.
- 2026-05-07: Added AI context docs: `Projectmap.json`, `docs/ai-context.md`, ADRs, and initial setup log.
- 2026-05-07: Added issue priority order for AI implementation workflow.
- 2026-05-07: All 11 priority issues completed (see Issue Priority Order above).
- 2026-05-08: [#29] Connected ts-morph sensor to default scanner path. `scanFiles()` now uses `inferTagsFromTsMorph` with regex fallback for style/notification/infra tags. 46/46 tests pass, scan detects 2 findings.
- 2026-05-08: [#30] Added `toPosixPath` helper in `packages/core`, applied consistently in `fileScanner.ts` and `loadRules.ts`. Added `classifyLayer` Windows-path tests and `pathUtils` unit tests. 53/53 tests pass.
- 2026-05-08: [#31] Added `npm run arch` to `npm run verify` pipeline. Arch guard is now blocking. CI runs `npm run verify`. 53/53 tests, 0 dependency violations.
- 2026-05-08: [#35] Added supplementary string-based tag detection: `caches.`, `navigator.storage` → persistence; `ky.` → transport. Merged with AST tags via `mergeTags()`. 55/55 tests, 2 new tests for regressed signals.
- 2026-05-08: [#36] Added temp source file safety: `tempSourceFileName()` uses actual file extension instead of always `.tsx`. Wrapped AST analysis in `try/finally` to guarantee `removeSourceFile` cleanup. 57/57 tests, 2 new extension-safety tests.
- 2026-05-12: [#39] Updated requirements/docs: shifted from manual copy-paste AI prompts to agent-readable state machine. Added Agent Mode concept, "Static facts, AI-assisted decisions" principle, ADR 0006, and updated README/ai-context/architecture/Projectmap.json. No code changes.
- 2026-05-12: [#40] Implemented Agent Mode MVP. Added `npm run agent` command with `--no-code-changes` safety, agent-state.json, next-action.json, agent-summary.md outputs. Added reliability metrics (filesScanned, unknownRatio, boundaryConfidence), next-action selection (draft/refine/review/complete), and 22 unit tests. Typecheck/tests/arch pass.
- 2026-05-12: [Step 6] Responsibility tag sensor improvements: added AST-level notification detection (toast, notify, console.warn/error) in ts-morph sensor; enhanced supplementary string tags with CacheStorage, ofetch/$fetch, cache pattern detection. 3 new tests, 91 total.
- 2026-05-12: [#48] Tightened Agent Mode safety defaults: `--no-code-changes` is now default for `agent` command. Added action-specific `outputFiles` (boundaryscope.generated.yaml, finding-decisions.md). Preserved `--out` in verification command. 7 new tests, 98 total. Codex CLI review: MERGE_READY on round 1.
- 2026-05-12: [#50] Clarified Agent Mode schema: added structured `artifacts` (path+operation+purpose), `context` (targetDirectory+rulesFile+outDir), and machine-readable `safety` booleans (noApplicationSourceChanges, allowRuleFileChanges, allowReportFileChanges, commitAllowed, pushAllowed, pullRequestAllowed) to next-action.json and agent-state.json. Added buildArtifacts, buildNextActionContext, buildSafetyScope functions. 12 new tests, 109 total. Codex CLI review: MERGE_READY on round 3.
- 2026-05-12: [#52] Added Executive Diagnosis, cross-layer dependency matrix, suspicious dependency directions, top refactor candidates, and boundary model review to reports. New types in core model, new aggregators.ts with 6 aggregation functions, enriched buildReport, reordered and extended renderMarkdown sections. 21 new tests (15 aggregator unit + 6 fixture integration), 130 total. Detection remains deterministic, no LLM API added, no auto-refactoring.
- 2026-05-13: [#54] Added synthetic vibe-coded tangled fixture at `tests/fixtures/synthetic/vibe-coded-tangled-app/` encoding god file, dumping-ground utility, mixed-responsibility hook, mixed types, and side-effectful component. PR #61.
- 2026-05-13: [#56] Added synthetic clean-architecture tangled fixture at `tests/fixtures/synthetic/architecture-aware-tangled-app/` encoding 4+ boundary violations and 2+ responsibility concentration cases with METADATA.md and EXPECTED_FINDINGS.md. PR #62.
- 2026-05-13: [#55] Added EXPECTED_VALUE.md for vibe-coded fixture defining Green/Yellow/Red evaluation criteria based on free-form human notes. PR #63.
- 2026-05-13: [#57] Added synthetic-vibe-coded.rules.yaml and synthetic-clean-architecture.rules.yaml rule files plus README documentation for synthetic scan commands. PR #64.
- 2026-05-13: [#48] Closed on GitHub as already implemented (commit 4dca985).
- 2026-05-13: [#65] Added per-finding confidence, evidenceStrength, falsePositiveRisk, whyNow to Finding type. Populated in responsibility concentration and boundary violation analyzers. Rendered in Markdown report and AI refactor prompts. 6 new tests.
- 2026-05-13: [#66] Added Architecture Policy section, Recommended Repair Order section, and single conservative fix AI prompt to Markdown report. Pass rules to renderMarkdown from CLI. 3 new integration tests.
- 2026-05-13: [#59] Ran AI recursive cleanup evaluation on vibe-coded-tangled-app. Re-scanned fixture with improved report (#65/#66), extracted NotificationBanner from App.tsx (2 files, safe), verified (143 tests, typecheck pass), re-scanned working copy, compared before/after, and wrote ai-cleanup-notes.md + value-evaluation.generated.md. Verdict: Green.
- 2026-05-13: [#60] Closed #59, re-scanned architecture-aware fixture with latest report, reviewed both fixture experiments, wrote final-product-value-judgment.md, ran architecture-aware cleanup experiment (Button.tsx, shared→usecase violation resolved, 6→5 violations), updated judgment with additional evidence. Verdict: Yes — continue development. Closed #60.
- 2026-05-13: [#70] Prepared public-ready docs, AI use cases, and initial agent skills. Added bilingual README (English + Japanese), MIT LICENSE, CONTRIBUTING.md (no-support/fork-first), docs/project-bootstrap.md, docs/safety-policy.md, 4 use-case docs, 4 generic agent skill docs, and 4 Codex SKILL.md files.
