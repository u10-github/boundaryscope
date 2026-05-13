import { describe, expect, it } from "vitest";
import { parseRules, classifyLayer } from "../packages/rules/src/index.js";

describe("parseRules", () => {
  it("parses valid rules", () => {
    const result = parseRules({
      layers: {
        ui: { paths: ["apps/**/pages/**"], can_import: ["usecase", "domain"] },
        domain: { paths: ["apps/**/domain/**"], can_import: ["shared"] },
      },
    });

    expect(result.layers).toHaveLength(2);
    expect(result.layers[0]?.layer).toBe("ui");
    expect(result.layers[0]?.paths).toEqual(["apps/**/pages/**"]);
    expect(result.layers[0]?.canImport).toEqual(["usecase", "domain"]);
  });

  it("accepts missing can_import as empty array", () => {
    const result = parseRules({
      layers: {
        ui: { paths: ["src/**"] },
      },
    });

    expect(result.layers[0]?.canImport).toEqual([]);
  });

  it("rejects missing layers", () => {
    expect(() => parseRules({})).toThrow(/must be a non-null object/);
  });

  it("rejects null layers", () => {
    expect(() => parseRules({ layers: null } as never)).toThrow(/must be a non-null object/);
  });

  it("rejects layers as array", () => {
    expect(() => parseRules({ layers: [] } as never)).toThrow(/must be a non-null object/);
  });

  it("rejects empty layers object", () => {
    expect(() => parseRules({ layers: {} })).toThrow(/must have at least one entry/);
  });

  it("rejects invalid layer name", () => {
    expect(() =>
      parseRules({
        layers: {
          invalid: { paths: ["src/**"] },
        },
      }),
    ).toThrow(/Invalid layer name.*'invalid'/);
  });

  it("rejects 'unknown' as layer name", () => {
    expect(() =>
      parseRules({
        layers: {
          unknown: { paths: ["src/**"] },
        },
      }),
    ).toThrow(/Invalid layer name.*'unknown'/);
  });

  it("rejects missing paths", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: {},
        },
      }),
    ).toThrow(/paths.*must be a non-empty array/);
  });

  it("rejects non-array paths", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: { paths: "src/**" as never },
        },
      }),
    ).toThrow(/paths.*must be an array/);
  });

  it("rejects empty paths array", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: { paths: [] },
        },
      }),
    ).toThrow(/paths.*must have at least one entry/);
  });

  it("rejects path with non-string element", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: { paths: [42 as never] },
        },
      }),
    ).toThrow(/paths.*must contain only strings/);
  });

  it("rejects non-array can_import", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: { paths: ["src/**"], can_import: "usecase" as never },
        },
      }),
    ).toThrow(/can_import.*must be an array/);
  });

  it("rejects invalid can_import value", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: { paths: ["src/**"], can_import: ["invalid"] },
        },
      }),
    ).toThrow(/Invalid can_import.*'invalid'/);
  });

  it("rejects can_import with 'unknown' value", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: { paths: ["src/**"], can_import: ["unknown"] },
        },
      }),
    ).toThrow(/Invalid can_import.*'unknown'/);
  });

  it("rejects non-string can_import element", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: { paths: ["src/**"], can_import: [42 as never] },
        },
      }),
    ).toThrow(/can_import\[0\].*must be a string/);
  });

  it("includes file path in error messages", () => {
    expect(() => parseRules({}, "/path/to/rules.yaml")).toThrow(/\/path\/to\/rules.yaml/);
  });

  it("accepts null/undefined can_import as empty", () => {
    const result = parseRules({
      layers: {
        ui: { paths: ["src/**"], can_import: null as never },
      },
    });

    expect(result.layers[0]?.canImport).toEqual([]);
  });

  it("rejects null layer config", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: null as never,
        },
      }),
    ).toThrow(/config must be a non-null object/);
  });

  it("rejects array as layer config", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: [] as never,
        },
      }),
    ).toThrow(/config must be a non-null object/);
  });

  it("rejects string as layer config", () => {
    expect(() =>
      parseRules({
        layers: {
          ui: "not-an-object" as never,
        },
      }),
    ).toThrow(/config must be a non-null object/);
  });
});

describe("classifyLayer", () => {
  const rules = parseRules({
    layers: {
      ui: { paths: ["apps/**/pages/**"] },
      domain: { paths: ["apps/**/domain/**"] },
    },
  });

  it("matches posix paths", () => {
    expect(classifyLayer("apps/demo/src/pages/SearchPage.tsx", rules)).toBe("ui");
  });

  it("matches Windows-style paths with backslashes", () => {
    expect(classifyLayer("apps\\demo\\src\\pages\\SearchPage.tsx", rules)).toBe("ui");
  });

  it("returns unknown for unmatched paths", () => {
    expect(classifyLayer("apps/demo/src/hooks/useSearch.ts", rules)).toBe("unknown");
  });
});
