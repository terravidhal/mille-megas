import { describe, expect, it } from "vitest";

import {
  importSettings,
  settingsFileName,
  settingsToJson,
} from "@/lib/settings-data";
import {
  SETTINGS_VERSION,
  defaultSettings,
  serializeSettings,
} from "@/lib/settings";

describe("importSettings", () => {
  it("round-trips an exported document", () => {
    const settings = defaultSettings("fr");
    settings.audio.format = "opus";
    settings.advanced.customInstance = true;
    settings.advanced.instanceUrl = "https://cobalt.example";

    const result = importSettings(settingsToJson(settings), "fr");

    expect(result).toEqual({ ok: true, settings });
  });

  it("refuses an empty file", () => {
    expect(importSettings("   ", "fr")).toEqual({
      ok: false,
      reason: "empty",
    });
  });

  it("refuses invalid JSON", () => {
    expect(importSettings("{", "fr")).toEqual({
      ok: false,
      reason: "json",
    });
  });

  it("refuses a JSON value without known settings", () => {
    expect(importSettings("{}", "fr")).toEqual({
      ok: false,
      reason: "shape",
    });
    expect(importSettings("[1,2,3]", "fr")).toEqual({
      ok: false,
      reason: "shape",
    });
    expect(importSettings('{"hello":"world"}', "fr")).toEqual({
      ok: false,
      reason: "shape",
    });
  });

  it("refuses a document from a newer schema", () => {
    expect(
      importSettings(
        JSON.stringify({ version: SETTINGS_VERSION + 1, language: "en" }),
        "fr",
      ),
    ).toEqual({ ok: false, reason: "version" });
  });

  it("normalizes a legacy flat document", () => {
    const result = importSettings(
      JSON.stringify({ language: "en", quality: "720" }),
      "fr",
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.settings.language).toBe("en");
    expect(result.settings.video.quality).toBe("720");
  });

  it("accepts a document that only changes the theme", () => {
    const result = importSettings(
      JSON.stringify({ version: SETTINGS_VERSION, theme: "dark" }),
      "fr",
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.settings.theme).toBe("dark");
  });

  it("accepts the stored settings document", () => {
    const stored = serializeSettings(defaultSettings("en"));
    expect(importSettings(stored, "fr")).toEqual({
      ok: true,
      settings: defaultSettings("en"),
    });
  });
});

describe("settings export helpers", () => {
  it("uses a stable file name", () => {
    expect(settingsFileName()).toBe("mille-megas-settings.json");
  });

  it("pretty-prints the settings", () => {
    const json = settingsToJson(defaultSettings("fr"));
    expect(json).toContain('\n  "version"');
  });
});
