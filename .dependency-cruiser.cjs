/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-core-imports-outside",
      comment: "packages/core must not import from sensors, rules, report, or apps",
      severity: "error",
      from: { path: "^packages/core/" },
      to: { path: "^packages/sensors/|^packages/rules/|^packages/report/|^apps/" },
    },
    {
      name: "no-sensors-imports-outside-core-and-rules",
      comment:
        "packages/sensors must not import from report or apps (may import from core and rules)",
      severity: "error",
      from: { path: "^packages/sensors/" },
      to: { path: "^packages/report/|^apps/" },
    },
    {
      name: "no-report-imports-outside-core",
      comment: "packages/report must not import from sensors, rules, or apps",
      severity: "error",
      from: { path: "^packages/report/" },
      to: { path: "^packages/sensors/|^packages/rules/|^apps/" },
    },
    {
      name: "no-rules-imports-outside-core",
      comment: "packages/rules must not import from sensors, report, or apps",
      severity: "error",
      from: { path: "^packages/rules/" },
      to: { path: "^packages/sensors/|^packages/report/|^apps/" },
    },
  ],
  options: {
    doNotFollow: {
      path: ["node_modules", "dist", "coverage", "reports", ".agent"],
    },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
