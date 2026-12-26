import { describe, expect, it } from "vitest";

import { en, fr, type Messages } from "@/lib/messages";

function flatten(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];

  return Object.entries(value).flatMap(([key, child]) =>
    flatten(child, prefix ? `${prefix}.${key}` : key),
  );
}

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null) return [];

  return Object.values(value).flatMap(collectStrings);
}

describe("translations", () => {
  it("has the same keys in French and English", () => {
    const french = flatten(fr).sort();
    const english = flatten(en as Messages).sort();
    expect(english).toEqual(french);
  });

  it("has no empty string", () => {
    for (const locale of [fr, en]) {
      for (const text of collectStrings(locale)) {
        expect(text.trim().length).toBeGreaterThan(0);
      }
    }
  });

  it("uses the localized brand name in each language", () => {
    expect(fr.header.brand).toBe("Mille Mégas");
    expect(en.header.brand).toBe("Mille Megas");
  });

  it("writes the French brand with an accent in every French string", () => {
    for (const text of collectStrings(fr)) {
      expect(text).not.toContain("Mille Megas");
    }
  });
});
