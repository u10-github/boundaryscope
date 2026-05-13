# ADR 0004: Treat graph visualization as secondary

- Status: Accepted
- Date: 2026-05-07

## Context

Dependency graphs can help users understand a codebase. However, the primary BoundaryScope mission is not codebase exploration. The primary mission is early detection of responsibility concentration and boundary violations so humans and AI can fix issues before the codebase breaks.

For the target user, a large graph can become hard to understand and may distract from the next safe action.

## Decision

The MVP will prioritize ranked findings and actionable reports over full graph visualization.

Reports should answer:

- Which files are risky?
- Why are they risky?
- Which boundary was violated?
- What is the safe first refactor step?
- What should an AI agent be asked to do next?

Full dependency graph visualization, interactive Boundary Map, React Flow/Cytoscape views, and codebase explorer UI are postponed.

## Consequences

Positive:

- MVP stays focused
- Non-professional users get actionable output first
- AI handoff is easier
- Less frontend/UI work in the initial setup

Negative:

- Less visual codebase exploration in early versions
- Some users may still need external graph tools for understanding full dependency structure

## Follow-up

- Add a simple graph view only after reports prove useful.
- Keep future graph features subordinate to findings, not the other way around.
