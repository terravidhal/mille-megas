import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { PageContent } from "@/components/page-content";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isLocale, locales } from "@/lib/locales";
import { getMessages } from "@/lib/messages";
import {
  PAGE_SLUGS,
  getPageContent,
  isPageSlug,
  isTechnicalPage,
} from "@/lib/pages";
import { SITE_URL } from "@/lib/seo";

export function generateStaticParams() {
  return locales.flatMap((locale) =>
    PAGE_SLUGS.map((page) => ({ locale, page })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; page: string }>;
}): Promise<Metadata> {
  const { locale, page } = await params;
  if (!isLocale(locale) || !isPageSlug(page)) return {};

  const content = getPageContent(locale, page);
  const brand = getMessages(locale).header.brand;
  const path = `/${locale}/${page}`;

  return {
    metadataBase: new URL(SITE_URL),
    title: `${content.title} — ${brand}`,
    description: content.description,
    alternates: {
      canonical: path,
      languages: {
        fr: `/fr/${page}`,
        en: `/en/${page}`,
        "x-default": `/fr/${page}`,
      },
    },
    openGraph: {
      title: `${content.title} — ${brand}`,
      description: content.description,
      type: "website",
      url: path,
      locale: locale === "fr" ? "fr_FR" : "en_GB",
      alternateLocale: locale === "fr" ? "en_GB" : "fr_FR",
    },
    robots: isTechnicalPage(page)
      ? { index: false, follow: false }
      : undefined,
  };
}

export default async function InfoPage({
  params,
}: {
  params: Promise<{ locale: string; page: string }>;
}) {
  const { locale, page } = await params;
  if (!isLocale(locale) || !isPageSlug(page)) notFound();

  const messages = getMessages(locale);
  const content = getPageContent(locale, page);
  const path = `/${page}`;

  return (
    <AppShell locale={locale} messages={messages} path={path}>
      <SiteHeader locale={locale} messages={messages} path={path} />

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 px-4 pb-12 pt-6 sm:px-8 md:pt-10"
      >
        <article className="mx-auto w-full max-w-3xl">
          <h1 className="font-display text-4xl font-extrabold leading-none tracking-tight text-foreground sm:text-5xl">
            {content.title}
          </h1>
          <p className="mt-4 max-w-2xl font-sans font-semibold text-base leading-7 text-muted-foreground">
            {content.intro}
          </p>

          <PageContent locale={locale} blocks={content.blocks} />

          <p className="mt-10 border-t border-border pt-5">
            <Link
              href={`/${locale}`}
              className="font-sans font-bold text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              {messages.header.homeLabel}
            </Link>
          </p>
        </article>
      </main>

      <SiteFooter locale={locale} messages={messages} />
    </AppShell>
  );
}
