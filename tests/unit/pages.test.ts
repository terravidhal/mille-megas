import { describe, expect, it } from "vitest";

import { locales } from "@/lib/locales";
import {
  PAGE_SLUGS,
  PUBLIC_PAGE_SLUGS,
  TECHNICAL_PAGE_SLUGS,
  getPageContent,
  isPageSlug,
  isTechnicalPage,
  pagePath,
  type PageBlock,
  type PageContent,
} from "@/lib/pages";

function collectStrings(value: unknown): string[] {
  if (typeof value === "string") return [value];
  if (typeof value !== "object" || value === null) return [];

  return Object.values(value).flatMap(collectStrings);
}

function blocksOf(content: PageContent): PageBlock[] {
  return content.blocks;
}

const forbiddenPlaces = [
  "paris",
  "france",
  "lyon",
  "marseille",
  "bordeaux",
  "europe",
  "belgique",
  "suisse",
  "canada",
  "états-unis",
  "united states",
];

describe("page registry", () => {
  it("lists the expected public and technical pages", () => {
    expect(PUBLIC_PAGE_SLUGS).toEqual([
      "a-propos",
      "journal",
      "faq",
      "communaute",
      "mentions-legales",
      "confidentialite",
      "conditions",
      "credits",
    ]);
    expect(TECHNICAL_PAGE_SLUGS).toEqual(["source", "statut"]);
    expect(PAGE_SLUGS).toHaveLength(10);
  });

  it("marks only source and status as technical", () => {
    for (const slug of PAGE_SLUGS) {
      expect(isTechnicalPage(slug)).toBe(
        slug === "source" || slug === "statut",
      );
    }
  });

  it("rejects unknown slugs and builds locale-aware paths", () => {
    expect(isPageSlug("a-propos")).toBe(true);
    expect(isPageSlug("mentions-legales")).toBe(true);
    expect(isPageSlug("une-page-inconnue")).toBe(false);
    expect(pagePath("fr", "credits")).toBe("/fr/credits");
    expect(pagePath("en", "statut")).toBe("/en/statut");
    expect(pagePath("fr", "journal")).toBe("/fr/journal");
    expect(pagePath("en", "faq")).toBe("/en/faq");
  });
});

describe("page content", () => {
  it("has a title, description and intro for every locale and page", () => {
    for (const locale of locales) {
      for (const slug of PAGE_SLUGS) {
        const content = getPageContent(locale, slug);
        expect(content.title.trim().length).toBeGreaterThan(0);
        expect(content.description.trim().length).toBeGreaterThan(0);
        expect(content.intro.trim().length).toBeGreaterThan(0);
        expect(blocksOf(content).length).toBeGreaterThan(0);
      }
    }
  });

  it("uses unique titles and descriptions within a language", () => {
    for (const locale of locales) {
      const titles = new Set<string>();
      const descriptions = new Set<string>();
      for (const slug of PAGE_SLUGS) {
        const content = getPageContent(locale, slug);
        titles.add(content.title);
        descriptions.add(content.description);
      }
      expect(titles.size).toBe(PAGE_SLUGS.length);
      expect(descriptions.size).toBe(PAGE_SLUGS.length);
    }
  });

  it("has no empty string in any page", () => {
    for (const locale of locales) {
      for (const slug of PAGE_SLUGS) {
        for (const text of collectStrings(getPageContent(locale, slug))) {
          expect(text.trim().length).toBeGreaterThan(0);
        }
      }
    }
  });

  it("uses real routes, never anchor links", () => {
    for (const locale of locales) {
      for (const slug of PAGE_SLUGS) {
        for (const block of getPageContent(locale, slug).blocks) {
          if (block.kind !== "links") continue;
          for (const link of block.items) {
            expect(link.label.trim().length).toBeGreaterThan(0);
            expect(link.href.startsWith("#")).toBe(false);
            if (link.href.startsWith("mailto:")) {
              expect(link.href).toMatch(/^mailto:[^@\s]+@[^@\s]+$/);
            } else if (link.external) {
              expect(link.href).toMatch(/^https:\/\//);
            } else {
              expect(link.href.startsWith("/")).toBe(true);
            }
          }
        }
      }
    }
  });

  it("keeps the original brand name out of the brand pages", () => {
    for (const locale of locales) {
      for (const slug of PAGE_SLUGS) {
        if (slug === "credits" || slug === "source") continue;
        const text = collectStrings(getPageContent(locale, slug))
          .join(" ")
          .toLowerCase();
        expect(text).not.toContain("cobalt");
      }
    }
  });

  it("writes the French brand with an accent on every page", () => {
    for (const slug of PAGE_SLUGS) {
      const text = collectStrings(getPageContent("fr", slug)).join(" ");
      expect(text).not.toContain("Mille Megas");
    }
  });

  it("names no city or country", () => {
    for (const locale of locales) {
      for (const slug of PAGE_SLUGS) {
        const text = collectStrings(getPageContent(locale, slug))
          .join(" ")
          .toLowerCase();
        for (const place of forbiddenPlaces) {
          expect(text).not.toContain(place);
        }
      }
    }
  });

  it("credits and source link the exact engine commit and licence", () => {
    const pinned = "b560379b4991b8cd7ff7f17f324a19a7cc207239";
    for (const locale of locales) {
      for (const slug of ["credits", "source"] as const) {
        const links = getPageContent(locale, slug)
          .blocks.filter((block) => block.kind === "links")
          .flatMap((block) =>
            block.kind === "links" ? block.items : [],
          );
        expect(links.some((link) => link.href.includes(pinned))).toBe(true);
        expect(
          links.some((link) => link.href.toLowerCase().includes("license")),
        ).toBe(true);
        expect(
          links.some((link) => link.href.includes("imputnet/cobalt")),
        ).toBe(true);
      }
    }
  });

  it("describes the open beta services on the status page", () => {
    for (const locale of locales) {
      const status = getPageContent(locale, "statut").blocks.find(
        (block) => block.kind === "status",
      );
      expect(status?.kind).toBe("status");
      if (status?.kind === "status") {
        const open = status.rows.filter((row) => row.tone === "open");
        const openText = open.map((row) => row.label).join(" ");
        expect(openText).toContain("SoundCloud");
        expect(openText).toContain("Vimeo");
        expect(openText).toContain("Dailymotion");
        expect(openText).toContain("TikTok");
        expect(openText).toContain("Twitch");
        const partial = status.rows.find((row) => row.tone === "partial");
        expect(partial?.label).toContain("Instagram");

        const later = status.rows.find((row) => row.label === "YouTube");
        expect(later?.tone).toBe("later");
      }
    }
  });

  it("ships a journal with dated entries", () => {
    for (const locale of locales) {
      const journal = getPageContent(locale, "journal");
      const headings = journal.blocks.filter(
        (block) => block.kind === "heading",
      );
      expect(headings.length).toBeGreaterThanOrEqual(4);
      const text = collectStrings(journal).join(" ").toLowerCase();
      expect(text).toContain("2026");
    }
  });

  it("ships an FAQ with real answers", () => {
    for (const locale of locales) {
      const faq = getPageContent(locale, "faq");
      const headings = faq.blocks.filter(
        (block) => block.kind === "heading",
      );
      expect(headings.length).toBeGreaterThanOrEqual(8);
      const paragraphs = faq.blocks.filter(
        (block) => block.kind === "paragraph",
      );
      expect(paragraphs.length).toBeGreaterThanOrEqual(8);
    }
  });

  it("keeps the community page honest and gives a mail contact", () => {
    for (const locale of locales) {
      const community = getPageContent(locale, "communaute");
      const text = collectStrings(community).join(" ").toLowerCase();
      expect(text).toContain(locale === "fr" ? "pas de" : "no chat server");
      expect(text).not.toContain("discord.gg");
      expect(text).not.toContain("https://");
      const links = community.blocks
        .filter((block) => block.kind === "links")
        .flatMap((block) => (block.kind === "links" ? block.items : []));
      expect(links.some((link) => link.href.startsWith("mailto:"))).toBe(true);
    }
  });

  it("keeps legal notices free of a postal address", () => {
    for (const locale of locales) {
      const legal = getPageContent(locale, "mentions-legales");
      const text = collectStrings(legal).join(" ").toLowerCase();
      expect(text).not.toMatch(/\d{1,5}\s+(rue|avenue|boulevard|street|road)/);
      expect(text).toContain(locale === "fr" ? "mentions" : "legal");
    }
  });
});
