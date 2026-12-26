import { describe, expect, it } from "vitest";

import manifest from "@/app/manifest";
import { BRAND } from "@/lib/brand";

describe("web app manifest", () => {
  const value = manifest();

  it("is installable with a name, scope and standalone display", () => {
    expect(value.name).toContain(BRAND.name);
    expect(value.short_name).toBe(BRAND.name);
    expect(value.start_url).toBe("/");
    expect(value.scope).toBe("/");
    expect(value.display).toBe("standalone");
    expect(value.theme_color).toBe(BRAND.background);
  });

  it("ships the 192, 512 and maskable icons", () => {
    expect(value.icons).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ sizes: "192x192", purpose: "any" }),
        expect.objectContaining({ sizes: "512x512", purpose: "any" }),
        expect.objectContaining({ sizes: "192x192", purpose: "maskable" }),
        expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
      ]),
    );
  });

  it("uses the new v3n icon paths", () => {
    const icons = value.icons ?? [];
    expect(icons.length).toBeGreaterThan(0);
    for (const icon of icons) {
      expect(icon.src).toMatch(/^\/brand\/mm-icon-.+-v3n\.png$/);
    }
  });

  it("shares a link through the `u` query parameter", () => {
    expect(value.share_target).toEqual({
      action: "/",
      method: "GET",
      enctype: "application/x-www-form-urlencoded",
      params: { url: "u" },
    });
  });
});
