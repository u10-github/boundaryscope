# ADR 0003: Build for NextRound first, keep OSS extraction possible

- Status: Accepted
- Date: 2026-05-07

## Context

BoundaryScope may become an OSS tool if it proves useful. However, the immediate goal is to make it useful for the maintainer's own AI-assisted NextRound development workflow.

Starting with a broad OSS product would increase scope too early.

## Decision

BoundaryScope starts as a local tool validated against NextRound-like TypeScript/React projects.

Reusable logic should be kept generic. NextRound-specific assumptions must live in rules, fixtures, examples, or docs, not in `packages/core`.

## Consequences

Positive:

- Faster feedback from real use
- Less premature generalization
- Clear first user and concrete constraints
- Future OSS extraction remains possible

Negative:

- Initial rules may be biased toward NextRound's folder structure
- General users may need configuration work later

## Follow-up

- Add examples rather than hard-coding NextRound details.
- Keep `nextround.rules.yaml` as a starter rule file, not a global default forever.
- Add a generic TypeScript/React starter rules file before OSS publication.
