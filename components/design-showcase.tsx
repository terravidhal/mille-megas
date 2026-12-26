"use client";

import { useState, type ReactNode } from "react";

import { BRAND } from "@/lib/brand";
import {
  AnimatedIcon,
  CheckIcon,
  ChevronDownIcon,
  PlusIcon,
  PrequelArrowRightIcon,
} from "./icons";
import type { Locale } from "@/lib/locales";
import { Button } from "./prequel/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from "./prequel/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "./prequel/dropdown-menu";
import { Progress } from "./prequel/progress";
import { Switch } from "./prequel/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./prequel/tabs";
import { useToast } from "./prequel/toast";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "./prequel/tooltip";
import { BrandBanner, BrandMark } from "./wordmark";

const copy = {
  fr: {
    kicker: "Interne · Lot 1",
    title: "Système de design",
    brandName: "Mille Mégas",
    intro:
      "Deux thèmes plats, sombre par défaut et clair en option, un accent violet qui porte le logo, les actions principales et l'état actif, la police Outfit auto-hébergée et les icônes PrequelUI Animate. Cette page n'est pas indexée.",
    identityTitle: "Identité",
    identityNote:
      "Le symbole garde l'ombre du croisement ; la variante plate ne sert qu'en dessous de 32 px. Les chemins sont dans lib/brand.ts.",
    accentLabel: "Accent",
    backgroundLabel: "Fond",
    typographyTitle: "Typographie",
    typographyHeading: "Collez un lien, récupérez le fichier.",
    typographyBody:
      "Le texte est volontairement gras et lisible : Outfit 500 pour le corps, 700 pour les contrôles et la navigation, 800 pour les titres. Les tailles sont un cran au-dessus du défaut, et le mono reste réservé au code et aux raccourcis.",
    typographyMono: "mille-megas_2026.mp4",
    controlsTitle: "Contrôles",
    primary: "Bouton principal",
    disabled: "Désactivé",
    withIcon: "Avec icône",
    switchLabel: "Réduire les animations",
    progressLabel: "Progression",
    tooltipLabel: "Survole-moi",
    tooltipText: "Une infobulle PrequelUI",
    tabsTitle: "Onglets",
    tabOne: "Vidéo",
    tabTwo: "Audio",
    tabThree: "Muet",
    tabOneBody: "Le fichier vidéo complet, avec le son.",
    tabTwoBody: "Seulement la piste audio, au format choisi.",
    tabThreeBody: "La vidéo sans son, pour les sous-titres plus tard.",
    overlaysTitle: "Surcouches",
    dialogOpen: "Ouvrir le dialogue",
    dialogTitle: "Remplacer le fichier ?",
    dialogDescription:
      "Le dialogue utilise le focus visible, la touche Échap et un voile sombre.",
    cancel: "Annuler",
    confirm: "Confirmer",
    menuOpen: "Ouvrir le menu",
    menuLabel: "Actions",
    menuCopy: "Copier le lien",
    menuDownload: "Télécharger",
    menuDelete: "Supprimer",
    toastTitle: "Notifications",
    toastSuccess: "Afficher un succès",
    toastError: "Afficher une erreur",
    toastSuccessTitle: "Réglages enregistrés",
    toastSuccessDescription: "Vos préférences restent sur cet appareil.",
    toastErrorTitle: "Impossible de copier",
    toastErrorDescription: "Le presse-papiers a refusé la demande.",
    stateTitle: "États",
    stateNote:
      "Le focus clavier est toujours visible. Les mouvements respectent prefers-reduced-motion.",
  },
  en: {
    kicker: "Internal · Lot 1",
    title: "Design system",
    brandName: "Mille Megas",
    intro:
      "Two flat themes, dark by default and light as an option, a violet accent that carries the logo, primary actions and active states, the self-hosted Outfit face and PrequelUI Animate icons. This page is not indexed.",
    identityTitle: "Identity",
    identityNote:
      "The symbol keeps the crossing shadow; the flat cut is only used below 32 px. Paths live in lib/brand.ts.",
    accentLabel: "Accent",
    backgroundLabel: "Background",
    typographyTitle: "Typography",
    typographyHeading: "Paste a link, get the file.",
    typographyBody:
      "Text is deliberately bold and legible: Outfit 500 for body copy, 700 for controls and navigation, 800 for headings. Sizes sit one notch above the default, and mono stays reserved for code and shortcuts.",
    typographyMono: "mille-megas_2026.mp4",
    controlsTitle: "Controls",
    primary: "Primary button",
    disabled: "Disabled",
    withIcon: "With icon",
    switchLabel: "Reduce motion",
    progressLabel: "Progress",
    tooltipLabel: "Hover me",
    tooltipText: "A PrequelUI tooltip",
    tabsTitle: "Tabs",
    tabOne: "Video",
    tabTwo: "Audio",
    tabThree: "Muted",
    tabOneBody: "The full video file, with sound.",
    tabTwoBody: "Only the audio track, in the chosen format.",
    tabThreeBody: "Video without sound, for subtitles later.",
    overlaysTitle: "Overlays",
    dialogOpen: "Open dialog",
    dialogTitle: "Replace the file?",
    dialogDescription:
      "The dialog keeps visible focus, supports Escape and uses a dark overlay.",
    cancel: "Cancel",
    confirm: "Confirm",
    menuOpen: "Open menu",
    menuLabel: "Actions",
    menuCopy: "Copy link",
    menuDownload: "Download",
    menuDelete: "Delete",
    toastTitle: "Notifications",
    toastSuccess: "Show a success",
    toastError: "Show an error",
    toastSuccessTitle: "Settings saved",
    toastSuccessDescription: "Your preferences stay on this device.",
    toastErrorTitle: "Could not copy",
    toastErrorDescription: "The clipboard refused the request.",
    stateTitle: "States",
    stateNote:
      "Keyboard focus is always visible. Motion respects prefers-reduced-motion.",
  },
} as const;

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={id} className="border-t border-border pt-8">
      <h2
        id={id}
        className="text-sm font-bold text-muted-foreground"
      >
        {title}
      </h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function Swatch({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="size-9 rounded-lg border border-border"
        style={{ backgroundColor: color }}
      />
      <span className="text-base font-medium text-foreground">{label}</span>
      <code className="font-mono font-normal text-xs text-muted-foreground">{value}</code>
    </div>
  );
}

export function DesignShowcase({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const { toast } = useToast();
  const [motionOn, setMotionOn] = useState(true);
  const [progress, setProgress] = useState(42);

  return (
    <div className="space-y-8" data-testid="design-showcase">
      <header>
        <p className="text-sm font-bold text-primary">
          {t.kicker}
        </p>
        <h1 className="mt-3 font-display text-4xl tracking-tight text-foreground sm:text-5xl">
          {t.title}
        </h1>
        <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
          {t.intro}
        </p>
      </header>

      <Section id="design-identity" title={t.identityTitle}>
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <span className="flex size-14 items-center justify-center rounded-xl border border-border bg-card">
              <BrandMark className="h-8" />
            </span>
            <div>
              <p className="font-display text-xl lowercase tracking-tight text-foreground">
                {t.brandName}
              </p>
              <p className="text-sm font-medium text-muted-foreground">{t.identityNote}</p>
            </div>
          </div>
          <BrandBanner locale={locale} />
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            <Swatch label={t.accentLabel} value={BRAND.accent} color={BRAND.accent} />
            <Swatch
              label={t.backgroundLabel}
              value={BRAND.background}
              color={BRAND.background}
            />
          </div>
        </div>
      </Section>

      <Section id="design-typography" title={t.typographyTitle}>
        <div className="space-y-4">
          <p className="font-display text-3xl leading-tight tracking-tight text-foreground sm:text-4xl">
            {t.typographyHeading}
          </p>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
            {t.typographyBody}
          </p>
          <code className="inline-block rounded-lg border border-border bg-code px-3 py-1.5 font-mono font-normal text-xs text-foreground">
            {t.typographyMono}
          </code>
        </div>
      </Section>

      <Section id="design-controls" title={t.controlsTitle}>
        <div className="space-y-6">
          <div className="flex flex-wrap items-center gap-3">
            <Button>{t.primary}</Button>
            <Button disabled>{t.disabled}</Button>
            <Button>
              {t.withIcon}
              <AnimatedIcon animateOnHover animation="hover">
                <PrequelArrowRightIcon className="size-4" />
              </AnimatedIcon>
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <Switch
              checked={motionOn}
              onCheckedChange={setMotionOn}
              aria-label={t.switchLabel}
            />
            <span className="text-sm text-muted-foreground">
              {t.switchLabel}
            </span>
          </div>

          <div className="max-w-xl space-y-3">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm text-muted-foreground">
                {t.progressLabel}
              </span>
              <span className="font-sans font-bold text-sm text-foreground">
                {progress}%
              </span>
            </div>
            <Progress value={progress} indicatorClassName="bg-primary" />
            <div className="flex flex-wrap gap-2">
              {[25, 60, 100].map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setProgress(value)}
                  className="rounded-md border border-border px-3 py-1 text-sm font-bold text-muted-foreground transition hover:border-primary/50 hover:text-foreground"
                >
                  {value}%
                </button>
              ))}
            </div>
          </div>

          <Tooltip>
            <TooltipTrigger>
              <Button>
                <AnimatedIcon animateOnHover animation="hover">
                  <PlusIcon className="size-4" />
                </AnimatedIcon>
                {t.tooltipLabel}
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t.tooltipText}</TooltipContent>
          </Tooltip>
        </div>
      </Section>

      <Section id="design-tabs" title={t.tabsTitle}>
        <Tabs defaultValue="video">
          <TabsList>
            <TabsTrigger value="video">{t.tabOne}</TabsTrigger>
            <TabsTrigger value="audio">{t.tabTwo}</TabsTrigger>
            <TabsTrigger value="muted">{t.tabThree}</TabsTrigger>
          </TabsList>
          <TabsContent value="video">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t.tabOneBody}
            </p>
          </TabsContent>
          <TabsContent value="audio">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t.tabTwoBody}
            </p>
          </TabsContent>
          <TabsContent value="muted">
            <p className="text-sm leading-relaxed text-muted-foreground">
              {t.tabThreeBody}
            </p>
          </TabsContent>
        </Tabs>
      </Section>

      <Section id="design-overlays" title={t.overlaysTitle}>
        <div className="space-y-8">
          <div className="flex flex-wrap items-center gap-3">
            <Dialog>
              <DialogTrigger asChild>
                <Button>{t.dialogOpen}</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>{t.dialogTitle}</DialogTitle>
                <DialogDescription>{t.dialogDescription}</DialogDescription>
                <DialogFooter>
                  <DialogClose asChild>
                    <button
                      type="button"
                      className="rounded-lg border border-border px-3 py-1.5 text-base font-bold text-muted-foreground transition hover:bg-accent hover:text-foreground"
                    >
                      {t.cancel}
                    </button>
                  </DialogClose>
                  <DialogClose asChild>
                    <Button>{t.confirm}</Button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button>
                  {t.menuOpen}
                  <AnimatedIcon animateOnHover animation="hover">
                    <ChevronDownIcon className="size-4" />
                  </AnimatedIcon>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuLabel>{t.menuLabel}</DropdownMenuLabel>
                <DropdownMenuItem
                  onSelect={() =>
                    toast({
                      title: t.toastSuccessTitle,
                      description: t.toastSuccessDescription,
                      tone: "success",
                    })
                  }
                >
                  {t.menuCopy}
                </DropdownMenuItem>
                <DropdownMenuItem onSelect={() => setProgress(100)}>
                  {t.menuDownload}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => setProgress(0)}>
                  {t.menuDelete}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <div>
            <p className="text-sm font-bold text-muted-foreground">
              {t.toastTitle}
            </p>
            <div className="mt-3 flex flex-wrap gap-3">
              <Button
                onClick={() =>
                  toast({
                    title: t.toastSuccessTitle,
                    description: t.toastSuccessDescription,
                    tone: "success",
                  })
                }
              >
                <AnimatedIcon animateOnHover animation="hover">
                  <CheckIcon className="size-4" />
                </AnimatedIcon>
                {t.toastSuccess}
              </Button>
              <Button
                onClick={() =>
                  toast({
                    title: t.toastErrorTitle,
                    description: t.toastErrorDescription,
                    tone: "destructive",
                  })
                }
              >
                {t.toastError}
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Section id="design-states" title={t.stateTitle}>
        <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {t.stateNote}
        </p>
      </Section>
    </div>
  );
}
