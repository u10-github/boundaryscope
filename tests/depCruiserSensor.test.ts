import { describe, expect, it } from "vitest";
import { parseDepCruiserJson } from "../packages/sensors/src/index.js";
import { parseRules } from "../packages/rules/src/index.js";

const RULES = parseRules({
  layers: {
    ui: {
      paths: ["apps/**/src/pages/**", "apps/**/src/components/**"],
      can_import: ["usecase", "domain", "shared"],
    },
    adapter: {
      paths: ["apps/**/src/features/**/storage/**"],
      can_import: ["domain", "shared"],
    },
  },
});

describe("parseDepCruiserJson", () => {
  it("converts depcruiser modules to FileNode array", () => {
    const result = parseDepCruiserJson(
      {
        modules: [
          {
            source: "apps/demo/src/pages/SearchPage.tsx",
            dependencies: [
              {
                resolved: "apps/demo/src/features/search/storage/localListStorage.ts",
                module: "../features/search/storage/localListStorage",
              },
            ],
          },
          {
            source: "apps/demo/src/features/search/storage/localListStorage.ts",
            dependencies: [],
          },
        ],
      },
      ".",
      RULES,
    );

    expect(result.files).toHaveLength(2);
    expect(result.edges).toHaveLength(1);
    expect(result.edges[0]?.from).toBe("apps/demo/src/pages/SearchPage.tsx");
    expect(result.edges[0]?.to).toBe("apps/demo/src/features/search/storage/localListStorage.ts");
  });

  it("classifies layers via rules", () => {
    const result = parseDepCruiserJson(
      {
        modules: [
          {
            source: "apps/demo/src/pages/SearchPage.tsx",
            dependencies: [],
          },
        ],
      },
      ".",
      RULES,
    );

    expect(result.files[0]?.layer).toBe("ui");
  });

  it("skips edges to files not in the module set", () => {
    const result = parseDepCruiserJson(
      {
        modules: [
          {
            source: "apps/demo/src/pages/SearchPage.tsx",
            dependencies: [
              {
                resolved: "external/not-in-set.ts",
                module: "external",
              },
            ],
          },
        ],
      },
      ".",
      RULES,
    );

    expect(result.edges).toHaveLength(0);
  });

  it("computes incoming dependents", () => {
    const result = parseDepCruiserJson(
      {
        modules: [
          {
            source: "a.ts",
            dependencies: [{ resolved: "b.ts", module: "./b" }],
          },
          {
            source: "b.ts",
            dependencies: [],
          },
        ],
      },
      ".",
      RULES,
    );

    const b = result.files.find((f) => f.path === "b.ts");
    expect(b?.incomingDependents).toBe(1);
  });
});
