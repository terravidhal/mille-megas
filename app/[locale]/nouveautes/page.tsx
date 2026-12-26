import { notFound, permanentRedirect } from "next/navigation";

import { isLocale, locales } from "@/lib/locales";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

// The changelog moved to /journal. Keep the old address working for anyone
// who bookmarked it during the beta.
export default async function LegacyUpdatesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  permanentRedirect(`/${locale}/journal`);
}
