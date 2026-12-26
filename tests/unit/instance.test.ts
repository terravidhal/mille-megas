import { describe, expect, it } from "vitest";

import {
  customInstanceFromSettings,
  validateInstanceUrl,
} from "@/lib/instance";
import { defaultSettings } from "@/lib/settings";

function withAdvanced(
  patch: Partial<ReturnType<typeof defaultSettings>["advanced"]>,
) {
  const settings = defaultSettings("fr");
  settings.advanced = { ...settings.advanced, ...patch };
  return settings;
}

describe("validateInstanceUrl", () => {
  it("accepts http and https addresses", () => {
    expect(validateInstanceUrl("https://cobalt.example")).toEqual({
      ok: true,
      baseUrl: "https://cobalt.example",
    });
    expect(validateInstanceUrl("http://127.0.0.1:9000/base/")).toEqual({
      ok: true,
      baseUrl: "http://127.0.0.1:9000/base",
    });
  });

  it("adds https to a bare host", () => {
    expect(validateInstanceUrl("cobalt.example")).toEqual({
      ok: true,
      baseUrl: "https://cobalt.example",
    });
  });

  it("rejects empty values and other schemes", () => {
    expect(validateInstanceUrl("   ")).toEqual({
      ok: false,
      reason: "empty",
    });
    expect(validateInstanceUrl("javascript:alert(1)")).toEqual({
      ok: false,
      reason: "invalid",
    });
    expect(validateInstanceUrl("ftp://example.org")).toEqual({
      ok: false,
      reason: "invalid",
    });
  });

  it("rejects credentials embedded in the address", () => {
    expect(validateInstanceUrl("https://user:pass@example.org")).toEqual({
      ok: false,
      reason: "invalid",
    });
  });
});

describe("customInstanceFromSettings", () => {
  it("returns null while the switch is off", () => {
    expect(
      customInstanceFromSettings(
        withAdvanced({ instanceUrl: "https://cobalt.example" }),
      ),
    ).toBeNull();
  });

  it("returns the endpoint and the trimmed key", () => {
    expect(
      customInstanceFromSettings(
        withAdvanced({
          customInstance: true,
          instanceUrl: " https://cobalt.example/ ",
          useAccessKey: true,
          accessKey: "  key-123  ",
        }),
      ),
    ).toEqual({ baseUrl: "https://cobalt.example", apiKey: "key-123" });
  });

  it("ignores the key when its switch is off", () => {
    expect(
      customInstanceFromSettings(
        withAdvanced({
          customInstance: true,
          instanceUrl: "cobalt.example",
          useAccessKey: false,
          accessKey: "key-123",
        }),
      ),
    ).toEqual({ baseUrl: "https://cobalt.example", apiKey: null });
  });

  it("returns null for an invalid address", () => {
    expect(
      customInstanceFromSettings(
        withAdvanced({ customInstance: true, instanceUrl: "not a url" }),
      ),
    ).toBeNull();
  });
});
