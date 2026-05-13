# ADR 0006: Agent Mode — shift to AI agent-readable scan state machine

Date: 2026-05-12

## Status

Accepted

## Context

BoundaryScope originally produced Markdown reports with AI handoff prompts that humans would copy into AI coding tools. This assumed a human-in-the-middle workflow: run tool → read report → copy prompt → paste into AI → get answer.

As AI coding tools (Codex, Cursor Agent, Claude Code) become the primary interface for the target users, the handoff should be machine-readable directly. The tool should produce static facts and next-action instructions that AI agents can follow without human copy-paste.

## Decision

Shift BoundaryScope's primary output model from human-copy-paste prompts to agent-readable state files.

### Product principle

```
Static facts, AI-assisted decisions.
```

### What changes

- Add Agent Mode CLI command (`npm run agent`) that produces `agent-state.json`, `next-action.json`, and `agent-summary.md` in addition to existing `report.json` and `report.md`.
- `agent-state.json` contains scan status, reliability metrics, and safety flags.
- `next-action.json` contains machine-readable instructions, verification command, `doneWhen` conditions, and forbidden actions.
- `agent-summary.md` is a concise human summary suitable as an AI agent's final response.
- Agent Mode defaults to `--no-code-changes` safety mode.
- The existing `npm run scan` and its outputs continue to work unchanged.

### What stays the same

- No LLM API integration.
- No automatic source-code refactoring.
- No hosted service.
- Clean Architecture Lite dependency rules remain unchanged.
- Core analyzers remain deterministic and sensor-agnostic.

### Why not an embedded LLM

- LLM integration would add cost, latency, dependency, and non-determinism.
- The MVP goal is to produce reliable static facts. Interpretation and decision-making belong in the external AI coding tool.

## Consequences

- Agents can run BoundaryScope, read state files, and continue without human intervention.
- The report package must render agent-state and next-action formats.
- The CLI must support `agent` subcommand with `--no-code-changes`.
- Manual `npm run scan` remains as a fallback for human-first usage.
- Future documentation and examples should show the Agent Mode workflow as the primary path.
