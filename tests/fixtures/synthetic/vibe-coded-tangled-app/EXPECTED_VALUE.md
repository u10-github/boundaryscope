# Expected Value — Vibe-coded Tangled App

## Evaluation Method

This fixture is evaluated through **free-form human notes**, not a strict checklist.

After running BoundaryScope against this fixture and reviewing the report, write lightweight notes about:

- What became easier to understand about the codebase structure
- What remained unclear or confusing in the report
- Whether the report helped you decide the first safe refactor (which 1-3 files to touch)
- Whether AI cleanup instructions became more concrete after the scan
- Whether re-running the scan after changes helped confirm improvement

The structured Green / Yellow / Red evaluation below is derived from these notes.

## Value Criteria

### Green

- The report helps a human decide the top files to read first.
- The report explains _why_ each file is risky (not just "this file is large").
- The first safe refactor can be limited to 1-3 files without guesswork.
- AI cleanup instructions become concrete: "extract X from file Y into module Z."
- Re-scanning after cleanup shows measurable improvement in findings.

### Yellow

- Risky files are visible in the report, but the priority or reasoning is weak.
- Human interpretation is still heavily required to decide what to do next.
- AI instructions can be derived from the report, but they are unsafe without careful human supervision.

### Red

- The report produces mostly noise: too many low-value findings or irrelevant tags.
- The next action after reading the report is unclear.
- AI cleanup tends toward large rewrites or architectural damage.
- Re-scanning does not help evaluate whether the situation improved.

## Product Value Dimensions

This fixture evaluates BoundaryScope across three value dimensions:

| Dimension                       | Question                                                                           |
| ------------------------------- | ---------------------------------------------------------------------------------- |
| Human usefulness                | Can a human understand the structure risk without reading the full codebase?       |
| AI recursive cleanup usefulness | Can an AI agent produce safe, bounded refactor instructions from the report?       |
| Product value                   | Does scanning this fixture help improve the tool itself (sensors, rules, reports)? |

## TODO

> When `architecture-aware-tangled-app` is added (see #56), also add an `EXPECTED_VALUE.md` to that fixture. Its criteria should additionally evaluate whether the report correctly distinguishes intended architecture from actual drift.
