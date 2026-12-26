import { afterEach, describe, expect, it, vi } from "vitest";

import { locales } from "@/lib/locales";
import { PUBLIC_PAGE_SLUGS, TECHNICAL_PAGE_SLUGS } from "@/lib/pages";
import {
  SITE_URL,
  buildRobots,
  buildSitemap,
  isIndexable,
} from "@/lib/seo";

describe("buildSitemap", () => {
  const sitemap = buildSitemap();
  const urls = sitemap.map((entry) => entry.url);

  it("lists the home page and public pages for every locale", () => {
    expect(sitemap).toHaveLength(locales.length * (1 + PUBLIC_PAGE_SLUGS.length));

    for (const locale of locales) {
      expect(urls).toContain(`${SITE_URL}/${locale}`);
      for (const slug of PUBLIC_PAGE_SLUGS) {
        expect(urls).toContain(`${SITE_URL}/${locale}/${slug}`);
      }
    }
  });

  it("keeps technical pages out of the sitemap", () => {
    for (const locale of locales) {
      for (const slug of TECHNICAL_PAGE_SLUGS) {
        expect(urls).not.toContain(`${SITE_URL}/${locale}/${slug}`);
      }
    }
  });

  it("provides French, English and default alternates", () => {
    for (const entry of sitemap) {
      expect(entry.url.startsWith(SITE_URL)).toBe(true);
      expect(entry.alternates?.languages?.fr).toContain(`${SITE_URL}/fr`);
      expect(entry.alternates?.languages?.en).toContain(`${SITE_URL}/en`);
      expect(entry.alternates?.languages?.["x-default"]).toContain(
        `${SITE_URL}/fr`,
      );
    }
  });
});

describe("buildRobots", () => {
  it("keeps every crawler out during the private beta", () => {
    const robots = buildRobots(false);
    expect(robots.rules).toEqual({ userAgent: "*", disallow: "/" });
    expect(robots.sitemap).toBeUndefined();
  });

  it("allows public pages and blocks technical pages after launch", () => {
    const robots = buildRobots(true);
    const rules = Array.isArray(robots.rules) ? robots.rules[0] : robots.rules;

    expect(rules.allow).toBe("/");
    expect(rules.disallow).toEqual(
      expect.arrayContaining([
        "/source",
        "/statut",
        "/fr/source",
        "/fr/statut",
        "/en/source",
        "/en/statut",
      ]),
    );
    expect(robots.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
    expect(robots.host).toBe(SITE_URL);
  });
});

describe("isIndexable", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is off by default", () => {
    expect(isIndexable()).toBe(false);
  });

  it("turns on only with SITE_INDEXABLE=1", () => {
    vi.stubEnv("SITE_INDEXABLE", "1");
    expect(isIndexable()).toBe(true);
  });
});
