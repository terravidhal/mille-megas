import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { DesignShowcase } from "@/components/design-showcase";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { isLocale, locales } from "@/lib/locales";
import { getMessages } from "@/lib/messages";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};

  const title =
    locale === "fr"
      ? "Système de design — Mille Mégas"
      : "Design system — Mille Megas";

  return {
    title,
    description:
      locale === "fr"
        ? "Page interne du système de design de Mille Mégas."
        : "Internal design system page for Mille Megas.",
    robots: { index: false, follow: false },
  };
}

export default async function DesignPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);

  return (
    <AppShell locale={locale} messages={messages} path="/design">
      <SiteHeader locale={locale} messages={messages} path="/design" />

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 px-4 pb-12 pt-6 sm:px-8 md:pt-10"
      >
        <div className="mx-auto w-full max-w-3xl">
          <DesignShowcase locale={locale} />
        </div>
      </main>

      <SiteFooter locale={locale} messages={messages} />
    </AppShell>
  );
}
