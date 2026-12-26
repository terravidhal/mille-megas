import Image from "next/image";

import type { Locale } from "@/lib/locales";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <Image
      src={BRAND.markSrc}
      alt=""
      aria-hidden="true"
      width={BRAND.markWidth}
      height={BRAND.markHeight}
      unoptimized
      priority
      className={cn("h-7 w-auto select-none", className)}
    />
  );
}

export function Wordmark({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  const french = locale === "fr";

  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <BrandMark />
      <Image
        src={french ? BRAND.wordmarkFrSrc : BRAND.wordmarkEnSrc}
        alt=""
        aria-hidden="true"
        width={french ? BRAND.wordmarkFrWidth : BRAND.wordmarkEnWidth}
        height={french ? BRAND.wordmarkFrHeight : BRAND.wordmarkEnHeight}
        unoptimized
        priority
        className="mm-wordmark-on-dark h-[22px] w-auto select-none"
      />
      <Image
        src={french ? BRAND.wordmarkFrSrc : BRAND.wordmarkEnSrc}
        alt=""
        aria-hidden="true"
        width={french ? BRAND.wordmarkFrWidth : BRAND.wordmarkEnWidth}
        height={french ? BRAND.wordmarkFrHeight : BRAND.wordmarkEnHeight}
        unoptimized
        priority
        className="mm-wordmark-on-light h-[22px] w-auto select-none"
      />
    </span>
  );
}

export function BrandBanner({
  locale,
  className,
}: {
  locale: Locale;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-6 py-7",
        className,
      )}
    >
      <Wordmark locale={locale} />
      <p className="font-sans font-bold text-sm text-muted-foreground">
        {locale === "fr" ? "téléchargeur" : "downloader"}
      </p>
    </div>
  );
}
