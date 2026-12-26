import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import "../globals.css";
import { PrequelMotionProvider } from "@/components/prequel/motion";
import { ToastProvider, Toaster } from "@/components/prequel/toast";
import { TooltipProvider } from "@/components/prequel/tooltip";
import { QueueProvider } from "@/components/queue-provider";
import { ServiceWorkerRegistrar } from "@/components/service-worker-registrar";
import { SettingsProvider } from "@/components/settings-provider";
import { ThemeScript } from "@/components/theme-script";
import { BRAND } from "@/lib/brand";
import { isLocale, locales } from "@/lib/locales";
import { SETTINGS_STORAGE_KEY } from "@/lib/settings";
import { getMessages } from "@/lib/messages";
import { themeInitScript } from "@/lib/theme";

// One self-hosted variable display face. next/font/local preloads the file,
// removes the external request and exposes it as a CSS variable for the whole
// app. Outfit carries the brand and stays readable from 500 to 800.
const outfit = localFont({
  src: "../fonts/outfit-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-outfit",
  fallback: [
    "ui-sans-serif",
    "system-ui",
    "-apple-system",
    "Segoe UI",
    "Roboto",
    "Helvetica Neue",
    "Arial",
    "sans-serif",
  ],
});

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

  const messages = getMessages(locale);

  return {
    metadataBase: new URL("https://millemegas.terravidhal.me"),
    applicationName: messages.header.brand,
    title: messages.meta.title,
    description: messages.meta.description,
    icons: {
      icon: [
        {
          url: BRAND.faviconSrc,
          sizes: "16x16 32x32 48x48",
          type: "image/x-icon",
        },
        {
          url: BRAND.favicon16SvgSrc,
          sizes: "16x16",
          type: "image/svg+xml",
        },
        { url: BRAND.faviconSvgSrc, sizes: "any", type: "image/svg+xml" },
      ],
      apple: [
        {
          url: BRAND.appleIconSrc,
          sizes: "180x180",
          type: "image/png",
        },
      ],
    },
    alternates: {
      canonical: `/${locale}`,
      languages: {
        fr: "/fr",
        en: "/en",
        "x-default": "/fr",
      },
    },
    openGraph: {
      title: messages.meta.title,
      description: messages.meta.description,
      type: "website",
      locale: locale === "fr" ? "fr_FR" : "en_GB",
      alternateLocale: locale === "fr" ? "en_GB" : "fr_FR",
      images: [
        {
          url: locale === "fr" ? BRAND.ogImageSrc : BRAND.ogImageEnSrc,
          width: BRAND.ogImageWidth,
          height: BRAND.ogImageHeight,
          alt: messages.meta.title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: messages.meta.title,
      description: messages.meta.description,
      images: [locale === "fr" ? BRAND.ogImageSrc : BRAND.ogImageEnSrc],
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0b" },
  ],
  colorScheme: "light dark",
};

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);

  return (
    <html lang={locale} className={outfit.variable} suppressHydrationWarning>
      <body>
        <ThemeScript html={themeInitScript(SETTINGS_STORAGE_KEY)} />
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-foreground focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-background"
        >
          {messages.a11y.skipToContent}
        </a>
        <SettingsProvider locale={locale}>
          <PrequelMotionProvider>
            <TooltipProvider>
              <ToastProvider>
                <QueueProvider>
                  <ServiceWorkerRegistrar />
                  {children}
                  <Toaster />
                </QueueProvider>
              </ToastProvider>
            </TooltipProvider>
          </PrequelMotionProvider>
        </SettingsProvider>
      </body>
    </html>
  );
}
