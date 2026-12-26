import Link from "next/link";

import type { Locale } from "@/lib/locales";
import type { PageBlock, PageLink, PageStatusTone } from "@/lib/pages";

const linkClass =
  "underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground";

const statusTone: Record<PageStatusTone, string> = {
  open: "bg-success",
  partial: "border border-success",
  later: "bg-muted-foreground/60",
  closed: "bg-destructive/80",
};

function PageLinkItem({
  locale,
  link,
}: {
  locale: Locale;
  link: PageLink;
}) {
  const content = (
    <>
      <span>{link.label}</span>
      {link.note ? (
        <span className="block font-sans font-semibold text-sm text-muted-foreground">
          {link.note}
        </span>
      ) : null}
    </>
  );

  if (link.href.startsWith("mailto:")) {
    return (
      <a href={link.href} className={linkClass}>
        {content}
      </a>
    );
  }

  if (link.external) {
    return (
      <a
        href={link.href}
        target="_blank"
        rel="noreferrer noopener"
        className={linkClass}
      >
        {content}
      </a>
    );
  }

  return (
    <Link href={`/${locale}${link.href}`} className={linkClass}>
      {content}
    </Link>
  );
}

function Block({ locale, block }: { locale: Locale; block: PageBlock }) {
  switch (block.kind) {
    case "heading":
      return (
        <h2 className="mt-8 font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl">
          {block.text}
        </h2>
      );
    case "paragraph":
      return (
        <p className="mt-3 font-sans font-semibold text-base leading-7 text-muted-foreground">
          {block.text}
        </p>
      );
    case "list":
      return (
        <ul className="mt-3 space-y-2">
          {block.items.map((item) => (
            <li
              key={item}
              className="flex gap-3 font-sans font-semibold text-base leading-7 text-muted-foreground"
            >
              <span
                aria-hidden="true"
                className="mt-2.5 size-1.5 shrink-0 rounded-full bg-foreground/60"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "links":
      return (
        <ul className="mt-4 space-y-2 font-sans font-semibold text-base">
          {block.items.map((link) => (
            <li key={`${link.label}-${link.href}`}>
              <PageLinkItem locale={locale} link={link} />
            </li>
          ))}
        </ul>
      );
    case "status":
      return (
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border px-4">
          {block.rows.map((row) => (
            <li
              key={row.label}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 font-sans font-semibold text-base"
            >
              <span className="text-foreground">{row.label}</span>
              <span className="inline-flex items-center gap-2 text-muted-foreground">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rounded-full ${statusTone[row.tone]}`}
                />
                {row.state}
              </span>
            </li>
          ))}
        </ul>
      );
    case "note":
      return (
        <p className="mt-4 rounded-xl border border-border bg-card px-4 py-3 font-sans font-semibold text-base leading-6 text-muted-foreground">
          {block.text}
        </p>
      );
    default:
      return null;
  }
}

export function PageContent({
  locale,
  blocks,
}: {
  locale: Locale;
  blocks: PageBlock[];
}) {
  return (
    <div>
      {blocks.map((block, index) => (
        <Block key={index} locale={locale} block={block} />
      ))}
    </div>
  );
}
