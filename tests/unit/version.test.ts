import { describe, expect, it } from "vitest";

import { BUILD_VERSION, isNewBuild } from "@/lib/version";

describe("isNewBuild", () => {
  it("detects a different build", () => {
    expect(isNewBuild("next-build", "old-build")).toBe(true);
  });

  it("ignores the build this tab already loaded", () => {
    expect(isNewBuild("same-build", "same-build")).toBe(false);
    expect(isNewBuild(BUILD_VERSION)).toBe(false);
  });

  it("ignores empty or non-string values", () => {
    expect(isNewBuild(undefined, BUILD_VERSION)).toBe(false);
    expect(isNewBuild(null, BUILD_VERSION)).toBe(false);
    expect(isNewBuild("", BUILD_VERSION)).toBe(false);
    expect(isNewBuild("   ", BUILD_VERSION)).toBe(false);
    expect(isNewBuild(42, BUILD_VERSION)).toBe(false);
  });

  it("compares trimmed values", () => {
    expect(isNewBuild("  other  ", "other")).toBe(false);
  });
});
