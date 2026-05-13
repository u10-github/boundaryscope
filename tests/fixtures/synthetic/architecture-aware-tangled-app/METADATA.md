# Architecture-aware Tangled App — Synthetic Fixture

- Type: synthetic, minimal, intentionally tangled
- Purpose: test whether BoundaryScope can detect boundary violations against an intended architecture
- Language: TypeScript / React (TSX)

## Intended Architecture

This fixture pretends to follow:

```text
core      = protected concepts and pure domain rules
extension = external concerns such as storage, network, browser APIs
app       = UI and user operations
shared    = reusable UI primitives
```

## Intended Violations

| File                                    | Violation                                                                                       |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `core/practice/taskModel.ts`            | Core depends on extension/storage                                                               |
| `core/practice/taskRules.ts`            | Core depends on extension/storage, browser APIs (localStorage, fetch)                           |
| `extension/api/publishClient.ts`        | Extension depends on app/toast                                                                  |
| `shared/ui/Button.tsx`                  | Shared imports from feature/app code                                                            |
| `features/practice/usePracticeTasks.ts` | Feature hook mixes storage, transport, domain, notification                                     |
| `app/PracticePage.tsx`                  | Responsibility concentration: UI + routing + localStorage + fetch + domain logic + notification |

## What This Is Not

- This is **not** a clean architecture example.
- This is **not** a realistic production app.
- This is **not** meant to compile or run — it is for static analysis only.

## Usage

```bash
npm run agent -- \
  --target tests/fixtures/synthetic/architecture-aware-tangled-app \
  --rules packages/rules/rules/synthetic-clean-architecture.rules.yaml \
  --out reports/experiments/architecture-aware-tangled-app \
  --no-code-changes
```
