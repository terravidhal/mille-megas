import { existsSync, readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { BRAND } from "@/lib/brand";

function publicFile(src: string) {
  return path.join(process.cwd(), "public", src.replace(/^\//, ""));
}

function sourceFiles(dir: string): string[] {
  const root = path.join(process.cwd(), dir);
  return readdirSync(root, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) return sourceFiles(path.relative(process.cwd(), full));
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

describe("brand", () => {
  it("locks the brand palette", () => {
    expect(BRAND.accent).toBe("#8B5CF6");
    expect(BRAND.background).toBe("#0A0A0B");
    expect(BRAND.fontVariable).toBe("--brand-font-display");
  });

  it("ships the v3n sharp-shadow mark, logos, flat fallback and wordmark", () => {
    for (const src of [
      BRAND.markSrc,
      BRAND.markShadowSrc,
      BRAND.markFlatSrc,
      BRAND.logoFrSrc,
      BRAND.logoEnSrc,
      BRAND.logoFrDarkSrc,
      BRAND.logoEnDarkSrc,
      BRAND.logoFrLightSrc,
      BRAND.logoEnLightSrc,
      BRAND.logoFrFlatSrc,
      BRAND.logoEnFlatSrc,
      BRAND.wordmarkFrSrc,
      BRAND.wordmarkEnSrc,
    ]) {
      expect(existsSync(publicFile(src)), src).toBe(true);
      if (src.startsWith("/brand/mm-") && !src.includes("wordmark")) {
        expect(src).toContain("-v3n");
      }
    }
  });

  it("ships the v3n icons, favicon and share images", () => {
    for (const src of [
      BRAND.faviconSrc,
      BRAND.faviconSvgSrc,
      BRAND.favicon16Src,
      BRAND.favicon16SvgSrc,
      BRAND.favicon32Src,
      BRAND.appleIconSrc,
      BRAND.icon192Src,
      BRAND.icon512Src,
      BRAND.iconMaskable192Src,
      BRAND.iconMaskable512Src,
      BRAND.ogImageSrc,
      BRAND.ogImageEnSrc,
    ]) {
      expect(existsSync(publicFile(src)), src).toBe(true);
    }

    for (const src of [
      BRAND.faviconSrc,
      BRAND.faviconSvgSrc,
      BRAND.favicon32Src,
      BRAND.appleIconSrc,
      BRAND.icon192Src,
      BRAND.icon512Src,
      BRAND.iconMaskable192Src,
      BRAND.iconMaskable512Src,
      BRAND.ogImageSrc,
      BRAND.ogImageEnSrc,
    ]) {
      expect(src).toContain("-v3n");
    }
  });

  it("draws the crossing shadow as a sharp clipPath band", () => {
    for (const src of [
      BRAND.markSrc,
      BRAND.logoFrSrc,
      BRAND.logoEnSrc,
      BRAND.logoFrDarkSrc,
      BRAND.logoEnDarkSrc,
      BRAND.logoFrLightSrc,
      BRAND.logoEnLightSrc,
      BRAND.faviconSvgSrc,
    ]) {
      const svg = readFileSync(publicFile(src), "utf8");
      expect(svg, src).toContain("clipPath");
      expect(svg, src).toContain("#6041D6");
      expect(svg, src).not.toMatch(/linearGradient|radialGradient|mask=/);
    }
  });

  it("references no blurred v3o brand file from the app source", () => {
    for (const dir of ["app", "components", "lib"]) {
      for (const file of sourceFiles(dir)) {
        const source = readFileSync(file, "utf8");
        expect(source, file).not.toMatch(/-v3o/);
      }
    }
  });
});
