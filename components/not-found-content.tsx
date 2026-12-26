"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { defaultLocale, isLocale, type Locale } from "@/lib/locales";
import { getMessages } from "@/lib/messages";
import { AppShell } from "./app-shell";
import { AnimatedIcon, ArrowRightIcon } from "./icons";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

function localeFromPath(pathname: string | null): Locale {
  const segment = pathname?.split("/")[1];
  return isLocale(segment) ? segment : defaultLocale;
}

export function NotFoundContent() {
  const locale = localeFromPath(usePathname());
  const messages = getMessages(locale);

  return (
    <AppShell locale={locale} messages={messages} path="/404">
      <SiteHeader locale={locale} messages={messages} />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex w-full flex-1 flex-col justify-center px-4 pb-16 pt-8 sm:px-8"
      >
        <div className="mx-auto w-full max-w-2xl">
          <div className="max-w-md">
            <p className="font-sans font-bold text-sm text-muted-foreground">
              {messages.notFound.kicker}
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground sm:text-5xl">
              {messages.notFound.title}
            </h1>
            <p className="mt-4 font-sans font-semibold text-base leading-7 text-muted-foreground">
              {messages.notFound.message}
            </p>
            <Link
              href={`/${locale}`}
              className="mt-8 inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-foreground px-5 font-sans font-bold text-base text-background transition-colors hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <AnimatedIcon animateOnHover animateOnTap animation="hover">
                <ArrowRightIcon className="size-4" />
              </AnimatedIcon>
              {messages.notFound.backHome}
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter locale={locale} messages={messages} />
    </AppShell>
  );
}
