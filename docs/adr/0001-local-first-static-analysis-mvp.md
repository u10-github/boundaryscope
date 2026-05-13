# ADR 0001: Start with a local-first static analysis MVP

- Status: Accepted
- Date: 2026-05-07

## Context

BoundaryScope is intended to help non-professional coders using AI detect codebase drift before it becomes difficult to repair.

The initial discussion considered whether AI semantic analysis should be part of the detector. The main risks to detect in the MVP are responsibility concentration and boundary violations. These risks leave static traces such as file size, imports, inferred responsibility tags, and layer rule violations.

## Decision

BoundaryScope MVP will be a local-first static analysis tool.

It will not require LLM API access. It will generate local JSON and Markdown reports.

The first sensors are lightweight local scanning, LOC counting, import extraction, responsibility tag inference, and YAML-based layer rules. dependency-cruiser, ts-morph, ESLint, and git history can be added later as replaceable sensors.

## Consequences

Positive:

- Reproducible findings
- No external code upload
- Lower cost
- CI-compatible direction
- Easier for AI agents to verify and extend

Negative:

- Less semantic understanding than an LLM-assisted review
- Some findings will be heuristic and may produce false positives
- Human/AI review is still required to decide whether a finding is truly important

## Follow-up

- Add dependency-cruiser JSON adapter as a sensor.
- Add ts-morph-based responsibility tag sensor.
- Keep LLM-based explanation or review as a later optional feature, not a primary detector.
