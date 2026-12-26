import { describe, expect, it } from "vitest";

import { fillTemplate } from "@/lib/format";
import { isLocale, locales, pickLocale } from "@/lib/locales";

describe("fillTemplate", () => {
  it("replaces known placeholders", () => {
    expect(fillTemplate("Retry in {limit} seconds", { limit: 30 })).toBe(
      "Retry in 30 seconds",
    );
  });

  it("keeps unknown placeholders visible", () => {
    expect(fillTemplate("{service} is closed", {})).toBe(
      "{service} is closed",
    );
  });
});

describe("locales", () => {
  it("lists French and English", () => {
    expect(locales).toEqual(["fr", "en"]);
    expect(isLocale("fr")).toBe(true);
    expect(isLocale("en")).toBe(true);
    expect(isLocale("de")).toBe(false);
  });

  it("picks the first supported language", () => {
    expect(pickLocale("en-GB,en;q=0.9,fr;q=0.8")).toBe("en");
    expect(pickLocale("fr-CA,fr;q=0.9")).toBe("fr");
    expect(pickLocale("de-DE,de;q=0.9,en;q=0.8")).toBe("en");
  });

  it("falls back to French", () => {
    expect(pickLocale(null)).toBe("fr");
    expect(pickLocale("de-DE")).toBe("fr");
  });
});
