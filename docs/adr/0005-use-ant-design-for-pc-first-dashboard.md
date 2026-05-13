# ADR 0005: Use Ant Design for PC-first developer dashboard

Date: 2026-05-07

## Status

Accepted

## Context

BoundaryScope is a CLI-first developer tool. A future dashboard will display scan findings, historical trends, and maybe basic configuration. The dashboard is secondary to the CLI/report MVP but the UI technology choice should be documented early to prevent drift.

## Decision

Use **Vite + React** with **Ant Design** for the initial developer dashboard.

### Why Ant Design

- PC-first component library optimized for data-dense dashboard interfaces (tables, forms, navigation).
- Conventional design language reduces visual decision-making for AI-generated UI code.
- Built-in TypeScript support.
- Consistent with the goal of practical clarity over visual differentiation.

### Why not Tailwind-only custom design

- Tailwind is flexible but requires significant design decisions per component.
- For a developer tool where predictability and convention matter more than visual originality, a component library reduces surface area for AI agents.
- Ant Design components still accept className overrides, so Tailwind can complement where needed.

### Why not shadcn/ui

- shadcn/ui generates component source into the project, which increases maintenance surface.
- For a PC-first dashboard, Ant Design's enterprise-focused component set (table, tree, form) is more directly useful than shadcn/ui's composition-first approach.

### Graph visualization remains secondary

- Per ADR 0004, full dependency graph visualization is a secondary feature.
- Ant Design does not include a graph library; a lightweight third-party graph component may be added later if needed.

## Consequences

- When dashboard implementation begins, add `antd` and `@ant-design/icons` as dependencies.
- Use Vite as the build tool and React as the UI framework.
- Add Playwright for UI smoke/accessibility checks when the dashboard has interactive flows.
- Continue prioritizing CLI fidelity and report quality over visual polish.

## Deferred

- Dashboard implementation (part of future scope, not current MVP).
- Graph visualization component selection.
- Mobile-first layout support.
