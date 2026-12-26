import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import {
  AnimatedIcon,
  HardDriveIcon,
  InfoIcon,
  RepeatIcon,
} from "@/components/icons";
import { RepairTool } from "@/components/repair-tool";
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

  return {
    title: locale === "fr" ? "Réparer une vidéo — Mille Mégas" : "Repair a video — Mille Megas",
    description:
      locale === "fr"
        ? "Réparez une vidéo ou un son qui s'ouvre mal, directement dans votre navigateur et sans perte de qualité."
        : "Repair a video or audio file that does not open properly, right in your browser and with no quality loss.",
    robots: { index: false, follow: false },
  };
}

const copy = {
  fr: {
    kicker: "Outil local · bêta",
    title: "Réparer",
    intro:
      "Une vidéo ne s'ouvre pas, n'affiche pas sa durée ou refuse d'avancer ? Déposez-la ici : nous la remettons en ordre, sans toucher à la qualité.",
    cards: [
      {
        title: "À quoi ça sert",
        text: "Certains fichiers sont complets mais mal rangés : le lecteur ne trouve ni la durée ni le bon endroit. L'outil les range dans un fichier propre, et peut aussi changer le format.",
      },
      {
        title: "Comment ça marche",
        text: "L'image et le son sont copiés tels quels. La qualité ne change pas et l'opération est rapide, car rien n'est recompressé.",
      },
      {
        title: "Sur votre appareil",
        text: "Le traitement est local : vos fichiers ne quittent pas le navigateur. Le moteur n'est chargé qu'à la première utilisation.",
      },
    ],
    back: "Retour à l'enregistrement",
  },
  en: {
    kicker: "Local tool · beta",
    title: "Repair",
    intro:
      "A video does not open, shows no duration or refuses to skip ahead? Drop it here: we put it back in order without touching its quality.",
    cards: [
      {
        title: "What it is for",
        text: "Some files are complete but badly arranged: the player finds neither the duration nor the right spot. The tool rearranges them into a clean file, and can also change the format.",
      },
      {
        title: "How it works",
        text: "Picture and sound are copied as they are. Quality stays the same and the operation is fast because nothing is recompressed.",
      },
      {
        title: "On your device",
        text: "Processing is local: your files do not leave the browser. The engine loads only on first use.",
      },
    ],
    back: "Back to saving",
  },
} as const;

export default async function RepairPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const messages = getMessages(locale);
  const t = copy[locale];

  return (
    <AppShell locale={locale} messages={messages} path="/reparer">
      <SiteHeader locale={locale} messages={messages} path="/reparer" />

      <main
        id="main-content"
        tabIndex={-1}
        className="w-full flex-1 px-4 pb-12 pt-6 sm:px-8 md:pt-10"
      >
        <div className="mx-auto w-full max-w-4xl">
          <p className="font-sans font-bold text-sm text-muted-foreground">
            {t.kicker}
          </p>
          <h1 className="mt-2 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground">
            {t.title}
          </h1>
          <p className="mt-4 max-w-2xl font-sans font-semibold text-base leading-7 text-muted-foreground">
            {t.intro}
          </p>

          <RepairTool locale={locale} />

          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {t.cards.map((card, index) => {
              const Icon =
                [RepeatIcon, HardDriveIcon, InfoIcon][index] ?? InfoIcon;
              return (
                <div key={card.title} className="flex gap-3">
                  <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground">
                    <AnimatedIcon animateOnHover animation="hover">
                      <Icon className="size-4" />
                    </AnimatedIcon>
                  </span>
                  <div>
                    <h2 className="font-sans font-extrabold text-base text-foreground">
                      {card.title}
                    </h2>
                    <p className="mt-1 font-sans font-semibold text-sm leading-6 text-muted-foreground">
                      {card.text}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <a
            href={`/${locale}`}
            className="mt-8 inline-flex h-10 items-center justify-center rounded-lg border border-border px-4 font-sans font-bold text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
          >
            {t.back}
          </a>
        </div>
      </main>

      <SiteFooter locale={locale} messages={messages} />
    </AppShell>
  );
}
