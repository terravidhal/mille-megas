import type { MetadataRoute } from "next";

import { locales } from "./locales";
import {
  PUBLIC_PAGE_SLUGS,
  TECHNICAL_PAGE_SLUGS,
  type PublicPageSlug,
} from "./pages";

export const SITE_URL = "https://millemegas.terravidhal.me";
export const API_URL = "https://millemorales-api.terravidhal.me";

const pagePriority: Record<PublicPageSlug, number> = {
  "a-propos": 0.7,
  journal: 0.6,
  faq: 0.8,
  communaute: 0.6,
  "mentions-legales": 0.4,
  confidentialite: 0.6,
  conditions: 0.6,
  credits: 0.5,
};

function languageAlternates(path: string): Record<string, string> {
  return {
    fr: `${SITE_URL}/fr${path}`,
    en: `${SITE_URL}/en${path}`,
    "x-default": `${SITE_URL}/fr${path}`,
  };
}

// Only public pages go in the sitemap. Technical pages stay out of search
// engines and out of the sitemap.
export function buildSitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of locales) {
    entries.push({
      url: `${SITE_URL}/${locale}`,
      changeFrequency: "monthly",
      priority: 1,
      alternates: { languages: languageAlternates("") },
    });

    for (const slug of PUBLIC_PAGE_SLUGS) {
      entries.push({
        url: `${SITE_URL}/${locale}/${slug}`,
        changeFrequency: "yearly",
        priority: pagePriority[slug],
        alternates: { languages: languageAlternates(`/${slug}`) },
      });
    }
  }

  return entries;
}

export function isIndexable(): boolean {
  return process.env.SITE_INDEXABLE === "1";
}

export function buildRobots(indexable: boolean): MetadataRoute.Robots {
  if (!indexable) {
    return {
      rules: {
        userAgent: "*",
        disallow: "/",
      },
    };
  }

  const technical = [
    ...TECHNICAL_PAGE_SLUGS.map((slug) => `/${slug}`),
    ...locales.flatMap((locale) =>
      TECHNICAL_PAGE_SLUGS.map((slug) => `/${locale}/${slug}`),
    ),
    "/infos-techniques",
    ...locales.map((locale) => `/${locale}/infos-techniques`),
  ];

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: technical,
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
