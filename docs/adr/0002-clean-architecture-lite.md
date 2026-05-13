# ADR 0002: Use Clean Architecture Lite

- Status: Accepted
- Date: 2026-05-07

## Context

BoundaryScope itself exists to detect boundary drift. Its own architecture should therefore keep boundaries simple and explicit.

The project should be easy for AI agents to modify without mixing responsibilities. At the same time, the MVP should not adopt heavyweight enterprise architecture patterns that slow down iteration.

## Decision

BoundaryScope will use Clean Architecture Lite.

Layers:

- `packages/core`: pure models and analyzers
- `packages/sensors`: adapters from source/tool facts into core models
- `packages/rules`: project rule loading and layer classification
- `packages/report`: local report assembly and rendering
- `apps/cli`: orchestration

The core must not depend on sensors, reports, YAML, filesystem, UI, or project-specific assumptions.

## Consequences

Positive:

- Easier to add sensors later
- Easier to test analyzers without external tools
- Easier for AI agents to respect boundaries
- Project concept and implementation style are aligned

Negative:

- More directories than a single-script prototype
- Some early boilerplate is necessary

## Follow-up

- Keep `Projectmap.json` aligned with actual directories.
- Add tests when new dependencies are introduced across layers.
- Avoid adding generic abstractions before there are at least two real use cases.
