import { describe, expect, it } from "vitest";
import { toPosixPath } from "../packages/core/src/index.js";

describe("toPosixPath", () => {
  it("converts backslashes to forward slashes", () => {
    expect(toPosixPath("apps\\demo\\src\\pages\\SearchPage.tsx")).toBe(
      "apps/demo/src/pages/SearchPage.tsx",
    );
  });

  it("leaves forward slashes unchanged", () => {
    expect(toPosixPath("apps/demo/src/pages/SearchPage.tsx")).toBe(
      "apps/demo/src/pages/SearchPage.tsx",
    );
  });

  it("handles mixed separators", () => {
    expect(toPosixPath("apps\\demo/src\\pages\\SearchPage.tsx")).toBe(
      "apps/demo/src/pages/SearchPage.tsx",
    );
  });

  it("handles empty string", () => {
    expect(toPosixPath("")).toBe("");
  });
});
