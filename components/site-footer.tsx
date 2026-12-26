import Link from "next/link";

import type { Locale } from "@/lib/locales";
import type { Messages } from "@/lib/messages";

const linkClass =
  "font-sans font-bold text-sm text-muted-foreground transition-colors hover:text-foreground hover:underline hover:underline-offset-4";

export function SiteFooter({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  const pages = [
    { href: `/${locale}/journal`, label: messages.footer.pages.journal },
    { href: `/${locale}/faq`, label: messages.footer.pages.faq },
    { href: `/${locale}/communaute`, label: messages.footer.pages.community },
    {
      href: `/${locale}/mentions-legales`,
      label: messages.footer.pages.legal,
    },
    { href: `/${locale}/a-propos`, label: messages.footer.pages.about },
    {
      href: `/${locale}/confidentialite`,
      label: messages.footer.pages.privacy,
    },
    { href: `/${locale}/conditions`, label: messages.footer.pages.terms },
    { href: `/${locale}/credits`, label: messages.footer.pages.credits },
    { href: `/${locale}/source`, label: messages.footer.resources.source },
    { href: `/${locale}/statut`, label: messages.footer.resources.status },
    {
      href: `/${locale}/infos-techniques`,
      label: messages.footer.resources.technical,
    },
  ];

  return (
    <footer className="mt-auto border-t border-border py-7">
      <div className="mx-auto grid w-full max-w-6xl gap-5 px-4 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
        <p className="font-sans font-semibold text-sm leading-6 text-muted-foreground">
          {messages.footer.termsBefore}
          <Link
            href={`/${locale}/conditions`}
            className="underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            {messages.footer.termsLink}
          </Link>
          {messages.footer.termsAfter}
        </p>
        <nav
          aria-label={messages.footer.pagesLabel}
          className="flex flex-wrap items-center gap-x-5 gap-y-2 lg:justify-end"
        >
          {pages.map((page) => (
            <Link key={page.href} href={page.href} className={linkClass}>
              {page.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
