# Project Bootstrap Guide

This guide explains how to introduce BoundaryScope into an existing TypeScript/React project.

## Prerequisites

- Node.js >= 24
- npm >= 11
- A clone of the BoundaryScope repository

## 1. Clone and build BoundaryScope

BoundaryScope is distributed as a **clone-and-run local tool**.

```bash
git clone https://github.com/<owner>/boundaryscope.git
cd boundaryscope
npm install
npm run build
```

Keep this checkout at a stable path. You will refer to it from your target project.

## 2. Add a config file (optional)

If you want custom layer rules, create `boundaryscope.config.yaml` in your project root:

```yaml
layers:
  ui:
    paths:
      - "src/components/**"
      - "src/pages/**"
    can_import:
      - ui
      - usecase
      - shared

  usecase:
    paths:
      - "src/usecases/**"
      - "src/hooks/**"
    can_import:
      - usecase
      - domain
      - adapter
      - shared

  domain:
    paths:
      - "src/core/**"
      - "src/domain/**"
    can_import:
      - domain
      - shared

  adapter:
    paths:
      - "src/adapters/**"
      - "src/api/**"
      - "src/storage/**"
    can_import:
      - adapter
      - domain
      - shared

  shared:
    paths:
      - "src/shared/**"
      - "src/lib/**"
      - "src/utils/**"
    can_import:
      - shared
```

If no config file exists, run BoundaryScope without `--rules` first, then the AI agent creates the initial rules based on `next-action.json` instructions (see Calibrate Rules use case).

## 3. Add npm scripts (recommended)

Add to your `package.json`:

```json
{
  "scripts": {
    "bs": "node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent --target . --no-code-changes",
    "bs:triage": "node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent --target . --no-code-changes",
    "bs:guard": "node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent --target . --rules boundaryscope.config.yaml --no-code-changes"
  }
}
```

Adjust the path to your BoundaryScope checkout.

## 4. Add .gitignore entry

Add to your `.gitignore`:

```
reports/boundary-scope/
```

The `reports/` directory contains generated scan results that should not be committed.

## 5. First run (without rules)

```bash
npm run bs
```

This produces unclassified dependency information under `reports/boundary-scope/`. The `next-action.json` will contain `action: draft_boundary_rules`, instructing the AI to create an initial rules file.

## 6. Draft and promote rules

Create `reports/boundary-scope/boundaryscope.generated.yaml` based on the project's directory structure, then promote it:

```bash
cp reports/boundary-scope/boundaryscope.generated.yaml boundaryscope.config.yaml
```

## 7. Re-run with rules

```bash
node /path/to/BoundaryScope/dist/apps/cli/src/main.js agent \
  --target . \
  --rules boundaryscope.config.yaml \
  --no-code-changes
```

## 8. Integrate with AI agents

Copy the relevant `.codex/skills/*` directories into your project's `.codex/skills/` to give your AI coding agent access to the BoundaryScope workflows.

See `docs/use-cases/` and `docs/agent-skills/` for the available workflows:

- [01-triage.md](use-cases/01-triage.md)
- [02-calibrate-rules.md](use-cases/02-calibrate-rules.md)
- [03-change-guard.md](use-cases/03-change-guard.md)
- [04-recursive-refactor.md](use-cases/04-recursive-refactor.md)

## What not to do

- Do not copy BoundaryScope's TypeScript source into your project.
- Do not commit `reports/boundary-scope/` to version control.
- Do not modify BoundaryScope's built-in rules (`packages/rules/rules/`).
- Do not run BoundaryScope with `--no-code-changes` if you intend to make changes (that flag prevents source modification).
