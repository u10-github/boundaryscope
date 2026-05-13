# Vibe-coded Tangled App — Synthetic Fixture

- Type: synthetic, minimal, intentionally tangled
- Purpose: test whether BoundaryScope can find structure and risk in a codebase without an explicit architecture model
- Language: TypeScript / React (TSX)

## Intended Problems

This fixture mimics a vibe-coded project: it works, but its structure is hard for humans to understand.

| File                          | Intended Problem                                                                                           |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `src/App.tsx`                 | God file — mixes UI, state, localStorage, fetch, validation, notification, and DTO mapping                 |
| `src/utils/helpers.ts`        | Dumping ground — date formatting, ID generation, storage access, API mapping, URL generation, display text |
| `src/hooks/useTasks.ts`       | Mixed responsibility — acts as application service: state, persistence, API sync, validation               |
| `src/types.ts`                | Mixed types — domain types, API DTOs, UI props, storage schema, form state, error types                    |
| `src/components/TaskCard.tsx` | Side-effectful component — display work + share API call + localStorage access + notification              |
| `src/hooks/useShare.ts`       | Mixed concerns — share API, notification state, URL building                                               |

## What This Is Not

- This is **not** a clean architecture example.
- This is **not** a realistic production app.
- This is **not** meant to compile or run — it is for static analysis only.

## Usage

```bash
npm run agent -- \
  --target tests/fixtures/synthetic/vibe-coded-tangled-app \
  --rules packages/rules/rules/synthetic-vibe-coded.rules.yaml \
  --out reports/experiments/vibe-coded-tangled-app \
  --no-code-changes
```
