# Expected Findings — Architecture-aware Tangled App

This document lists the types of findings BoundaryScope should detect in the `architecture-aware-tangled-app` fixture.

## Responsibility Concentration

- `app/PracticePage.tsx`: mixes UI rendering, localStorage access, fetch calls, domain logic (persistTask, shareTaskProgress), notification (showToast), and state management.
- `features/practice/usePracticeTasks.ts`: mixes storage, transport (publishTask), domain rules (persistTask, shareTaskProgress), and notification.

## Boundary Violations

1. **core → extension**: `core/practice/taskModel.ts` imports `extension/storage/localTaskStore`
2. **core → browser API**: `core/practice/taskRules.ts` uses `localStorage.getItem` and `fetch` directly
3. **extension → app**: `extension/api/publishClient.ts` imports `app/toast`
4. **shared → feature**: `shared/ui/Button.tsx` imports `features/practice/usePracticeTasks`

## What Should NOT Be Flagged

- Correct core-only files (if any are kept pure).
- Correct extension-only files (if any stay within allowed dependencies).

## Notes

- The exact finding count may vary depending on rule layer definitions and sensor capabilities.
- These are conceptual expectations, not exact match assertions.
