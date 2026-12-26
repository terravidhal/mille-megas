import { describe, expect, it } from "vitest";

import {
  DEFAULT_THEME,
  THEME_MODES,
  isThemeMode,
  resolveTheme,
  themeInitScript,
} from "@/lib/theme";

describe("theme modes", () => {
  it("defaults to automatic and lists the three choices", () => {
    expect(DEFAULT_THEME).toBe("dark");
    expect(THEME_MODES).toEqual(["auto", "light", "dark"]);
  });

  it("accepts only the supported modes", () => {
    expect(isThemeMode("auto")).toBe(true);
    expect(isThemeMode("light")).toBe(true);
    expect(isThemeMode("dark")).toBe(true);
    expect(isThemeMode("sepia")).toBe(false);
    expect(isThemeMode(undefined)).toBe(false);
    expect(isThemeMode(1)).toBe(false);
  });
});

describe("resolveTheme", () => {
  it("follows the system only in automatic mode", () => {
    expect(resolveTheme("auto", true)).toBe("dark");
    expect(resolveTheme("auto", false)).toBe("light");
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});

describe("theme init script", () => {
  const script = themeInitScript("mille-morales.settings");

  it("reads the saved theme before hydration", () => {
    expect(script).toContain('localStorage.getItem("mille-morales.settings")');
    expect(script).toContain('parsed.theme==="light"');
    expect(script).toContain('parsed.theme==="dark"');
    expect(script).toContain('parsed.theme==="auto"');
  });

  it("resolves automatic against the system preference", () => {
    expect(script).toContain('matchMedia("(prefers-color-scheme: dark)")');
    expect(script).toContain('theme==="auto"&&prefersDark');
  });

  it("writes the theme attribute and the browser colour", () => {
    expect(script).toContain('root.setAttribute("data-theme"');
    expect(script).toContain('"#0a0a0b"');
    expect(script).toContain('"#ffffff"');
  });
});
