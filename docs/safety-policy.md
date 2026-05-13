# Safety Policy

This document defines the safety constraints for AI agents using BoundaryScope.

## General principles

- BoundaryScope generates **diagnostic information only**. It does not execute refactorings.
- AI agents reading BoundaryScope output must follow the safety rules below.
- When in doubt, stop and ask the human.

## Rule 1: No source code changes during triage, calibration, or change guard

The following workflows must **never** modify source code:

- **Triage** (docs/use-cases/01-triage.md)
- **Calibrate rules** (docs/use-cases/02-calibrate-rules.md) — only rule files may change
- **Change guard** (docs/use-cases/03-change-guard.md)

If an AI agent detects that these workflows might cause source code changes, it must stop and ask for confirmation.

## Rule 2: One small iteration for recursive refactor

The **recursive refactor** workflow (docs/use-cases/04-recursive-refactor.md) is limited to:

- One refactoring candidate per iteration
- Behavior-preserving changes only
- Verification before and after

Do not expand the scope of a refactoring iteration without explicit human approval.

## Rule 3: No visible behavior changes

Refactoring must not change visible behavior:

- UI layout, text, colors, interaction behavior
- API request/response format
- Error messages shown to users
- Timing, logging, analytics events

## Rule 4: No API contract, schema, auth, or data migration changes

Do not change:

- Public API contracts (function signatures, export names, module paths)
- Persistence schema (database tables, storage keys, file formats)
- Authentication or session behavior
- Data migration behavior

These changes require explicit human approval regardless of what BoundaryScope reports.

## Rule 5: Verify after refactoring

After any refactoring:

1. Run typecheck: `npm run typecheck` or `tsc --noEmit`
2. Run tests: `npm run test`
3. Re-run BoundaryScope to confirm improvement
4. Verify no new architectural risks were introduced

## Rule 6: Reports are diagnoses, not proof

Treat `boundaryViolations: 0` as **"no violations detected under current rules"**, not as proof of a healthy architecture.

- Rules may be incomplete or misconfigured.
- Some violations require dynamic analysis to detect.
- Zero findings does not mean zero architectural risk.

## Rule 7: Do not include file contents in reports

Generated reports should include file paths, metrics, tags, and findings only.

File contents may only be included in reports if explicitly requested and with human confirmation.

## Rule 8: No external communication

- Do not send scanned source code to external services.
- Do not send report data to LLM APIs from within BoundaryScope.
- The AI agent reading reports may use its own LLM context, but should not exfiltrate source code.

## Violation handling

If an AI agent detects that it is about to violate any of these rules, it should:

1. Stop the current action.
2. Explain which rule would be violated and why.
3. Suggest a safe alternative.
4. Wait for human instruction before proceeding.
