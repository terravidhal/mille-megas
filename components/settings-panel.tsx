"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type ChangeEvent, type ReactNode } from "react";
import {
  AccessibilityIcon,
  AlertIcon,
  AnimatedIcon,
  PrequelChipIcon,
  PrequelDownloadIcon,
  PrequelFilmIcon,
  PrequelMusicIcon,
  PrequelRefreshIcon,
  PrequelSafeIcon,
  PrequelSubtitlesIcon,
  PrequelSunIcon,
  PrequelTagIcon,
  PrequelTrashIcon,
  PrequelUploadIcon,
  WrenchIcon,
  type IconComponent,
} from "./icons";

import {
  SUBTITLE_LANGS,
  subtitleLanguageLabel,
  type SubtitleSetting,
} from "@/lib/languages";
import { featureHasOpenService } from "@/lib/capabilities";
import { filenamePreviews } from "@/lib/filename";
import { validateInstanceUrl } from "@/lib/instance";
import { locales, type Locale } from "@/lib/locales";
import type { Messages } from "@/lib/messages";
import {
  AUDIO_BITRATES,
  AUDIO_FORMATS,
  FILENAME_STYLES,
  LOCAL_PROCESSING_MODES,
  VIDEO_CODECS,
  VIDEO_CONTAINERS,
  VIDEO_QUALITIES,
  type AudioBitrate,
  type AudioFormat,
  type FilenameStyle,
  type LocalProcessingMode,
  type VideoCodec,
  type VideoContainer,
  type VideoQuality,
} from "@/lib/request";
import { SAVE_METHODS, type SaveMethod } from "@/lib/save";
import type { SettingsUpdate } from "@/lib/settings";
import {
  clearBrowserData,
  importSettings,
  settingsFileName,
  settingsToJson,
  type SettingsImportFailure,
} from "@/lib/settings-data";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "./prequel/dialog";
import { Switch } from "./prequel/switch";
import { useToast } from "./prequel/toast";
import { SegmentedControl } from "./segmented-control";
import { useSettings } from "./settings-provider";

const qualityLabels: Record<VideoQuality, keyof Messages["form"]["quality"]> = {
  max: "max",
  "2160": "2160",
  "1440": "1440",
  "1080": "1080",
  "720": "720",
  "480": "480",
  "360": "360",
  "240": "240",
  "144": "144",
};

const codecLabels: Record<VideoCodec, keyof Messages["settings"]["codecNames"]> =
  {
    h264: "h264",
    av1: "av1",
    vp9: "vp9",
  };

const containerLabels: Record<
  VideoContainer,
  keyof Messages["settings"]["containerNames"]
> = {
  auto: "auto",
  mp4: "mp4",
  webm: "webm",
  mkv: "mkv",
};

const formatLabels: Record<AudioFormat, keyof Messages["form"]["format"]> = {
  best: "best",
  mp3: "mp3",
  ogg: "ogg",
  wav: "wav",
  opus: "opus",
};

const bitrateLabels: Record<AudioBitrate, keyof Messages["form"]["bitrate"]> = {
  "320": "320",
  "256": "256",
  "128": "128",
  "96": "96",
  "64": "64",
  "8": "8",
};

const saveMethodLabels: Record<
  SaveMethod,
  keyof Messages["settings"]["saveMethods"]
> = {
  ask: "ask",
  download: "download",
  share: "share",
  copy: "copy",
};

const filenameStyleLabels: Record<
  FilenameStyle,
  keyof Messages["settings"]["filenameStyles"]
> = {
  classic: "classic",
  basic: "basic",
  pretty: "pretty",
  nerdy: "nerdy",
};

const processingLabels: Record<
  LocalProcessingMode,
  keyof Messages["settings"]["processingModes"]
> = {
  disabled: "disabled",
  preferred: "preferred",
  forced: "forced",
};

type SectionId =
  | "appearance"
  | "accessibility"
  | "video"
  | "audio"
  | "metadata"
  | "saving"
  | "subtitles"
  | "processing"
  | "advanced";

const sectionIcons: Record<SectionId, IconComponent> = {
  appearance: PrequelSunIcon,
  accessibility: AccessibilityIcon,
  video: PrequelFilmIcon,
  audio: PrequelMusicIcon,
  metadata: PrequelTagIcon,
  saving: PrequelSafeIcon,
  subtitles: PrequelSubtitlesIcon,
  processing: PrequelChipIcon,
  advanced: WrenchIcon,
};

const selectClass =
  "w-full rounded-xl border border-border bg-card px-3.5 py-2.5 font-sans font-semibold text-sm text-foreground outline-none transition-colors focus:border-foreground/50";

const inputClass =
  "w-full rounded-xl border border-border bg-card px-3.5 py-2.5 font-sans font-semibold text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-foreground/50";

const actionButtonClass =
  "inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 font-sans font-semibold text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

const dangerButtonClass =
  "inline-flex h-9 items-center gap-2 rounded-lg border border-destructive/50 bg-card px-3 font-sans font-semibold text-sm text-destructive transition-colors hover:bg-destructive/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

function FieldLabel({ children }: { children: ReactNode }) {
  return (
    <span className="mb-2 block font-sans font-semibold text-sm text-muted-foreground">
      {children}
    </span>
  );
}

function SwitchRow({
  titleId,
  title,
  hint,
  checked,
  onChange,
}: {
  titleId: string;
  title: string;
  hint: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-5 rounded-xl border border-border px-4 py-3.5">
      <div className="min-w-0">
        <p id={titleId} className="font-sans font-semibold text-sm text-foreground">
          {title}
        </p>
        <p className="mt-1 font-sans font-semibold text-sm leading-5 text-muted-foreground">
          {hint}
        </p>
      </div>
      <Switch
        checked={checked}
        onCheckedChange={onChange}
        aria-labelledby={titleId}
      />
    </div>
  );
}

export function SettingsPanel({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  const router = useRouter();
  const { settings, update, replace, reset, clear } = useSettings();
  const { toast, dismiss } = useToast();
  const toastId = useRef<string | null>(null);
  const importRef = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState<SectionId>("appearance");
  const [pending, setPending] = useState<null | "reset" | "cache">(null);

  const bitrateDisabled =
    settings.audio.format === "best" || settings.audio.format === "wav";
  const showCodec = featureHasOpenService("videoCodec");
  const showContainer = featureHasOpenService("videoContainer");
  const showAllowH265 = featureHasOpenService("allowH265");
  const showConvertGif = featureHasOpenService("convertGif");
  const showBetterAudio = featureHasOpenService("betterAudio");
  const showAlwaysProxy = featureHasOpenService("alwaysProxy");
  const showAdvancedNote = !showCodec && !showContainer;
  const previews = filenamePreviews(settings.filename.style, {
    title: messages.settings.filenamePreviewTitle,
    author: messages.settings.filenamePreviewAuthor,
  });
  const instanceValidation = validateInstanceUrl(
    settings.advanced.instanceUrl,
  );
  const instanceError =
    settings.advanced.customInstance && !instanceValidation.ok
      ? instanceValidation.reason === "empty"
        ? messages.settings.instanceUrlEmpty
        : messages.settings.instanceUrlInvalid
      : null;

  function notifySaved() {
    if (toastId.current) dismiss(toastId.current);
    toastId.current = toast({
      title: messages.settings.saved,
      description: messages.settings.savedHint,
      tone: "success",
      duration: 1800,
    });
  }

  function commit(patch: SettingsUpdate) {
    update(patch);
    notifySaved();
  }

  function chooseLocale(next: Locale) {
    if (next === locale) return;
    update({ language: next });
    notifySaved();
    router.push(`/${next}/reglages`);
  }

  function importFailureMessage(reason: SettingsImportFailure): string {
    switch (reason) {
      case "empty":
        return messages.settings.importFailedEmpty;
      case "json":
        return messages.settings.importFailedJson;
      case "version":
        return messages.settings.importFailedVersion;
      default:
        return messages.settings.importFailedShape;
    }
  }

  async function onImportFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    let raw: string;
    try {
      raw = await file.text();
    } catch {
      toast({
        title: messages.settings.importFailedJson,
        tone: "destructive",
      });
      return;
    }

    const result = importSettings(raw, locale);
    if (!result.ok) {
      toast({
        title: importFailureMessage(result.reason),
        tone: "destructive",
      });
      return;
    }

    replace(result.settings);
    toast({
      title: messages.settings.imported,
      description: messages.settings.importedHint,
      tone: "success",
      duration: 1800,
    });

    if (result.settings.language !== locale) {
      router.push(`/${result.settings.language}/reglages`);
    }
  }

  function exportSettings() {
    const blob = new Blob([settingsToJson(settings)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = settingsFileName();
    document.body.append(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast({
      title: messages.settings.exported,
      description: messages.settings.exportedHint,
      tone: "success",
      duration: 1800,
    });
  }

  async function confirmPending(): Promise<void> {
    if (pending === "reset") {
      reset();
      setPending(null);
      toast({ title: messages.settings.resetDone, tone: "success" });
      return;
    }

    if (pending === "cache") {
      clear();
      await clearBrowserData();
      setPending(null);
      toast({ title: messages.settings.cacheCleared, tone: "success" });
    }
  }

  const sections = (Object.keys(sectionIcons) as SectionId[]).map((id) => ({
    id,
    label: messages.settings.sections[id],
    Icon: sectionIcons[id],
  }));

  return (
    <div className="w-full" data-testid="settings-panel">
      <header className="mb-7">
        <p className="font-sans font-semibold text-sm text-muted-foreground">
          {messages.header.beta}
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold leading-none tracking-tight text-foreground">
          {messages.settings.title}
        </h1>
        <p className="mt-3 max-w-xl font-sans font-semibold text-base leading-5 text-muted-foreground">
          {messages.settings.intro}
        </p>
      </header>

      <div className="grid gap-8">
        <nav
          aria-label={messages.settings.sectionsLabel}
          className="flex flex-wrap gap-1.5 border-b border-border pb-5"
        >
          {sections.map(({ id, label, Icon }) => {
            const current = id === active;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActive(id)}
                aria-current={current ? "true" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-left transition-colors",
                  current
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-foreground",
                )}
              >
                <AnimatedIcon
                  animateOnHover
                  animateOnTap
                  animation="hover"
                  className="inline-flex shrink-0"
                >
                  <Icon
                    className={cn(
                      "size-4 shrink-0",
                      current ? "text-primary-foreground" : "text-current",
                    )}
                  />
                </AnimatedIcon>
                <span className="font-semibold text-sm">
                  {label}
                </span>
              </button>
            );
          })}
        </nav>

        <div className="min-w-0">
          {active === "appearance" ? (
            <section aria-labelledby="settings-appearance">
              <h2
                id="settings-appearance"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.appearanceTitle}
              </h2>
              <p className="mt-2 max-w-xl font-sans font-semibold text-base leading-5 text-muted-foreground">
                {messages.settings.appearanceHint}
              </p>

              <div className="mt-5 space-y-6">
                <div>
                  <FieldLabel>{messages.settings.themeTitle}</FieldLabel>
                  <SegmentedControl
                    label={messages.settings.themeTitle}
                    value={settings.theme}
                    options={[
                      {
                        value: "auto",
                        label: messages.settings.themeAuto,
                      },
                      {
                        value: "light",
                        label: messages.settings.themeLight,
                      },
                      {
                        value: "dark",
                        label: messages.settings.themeDark,
                      },
                    ]}
                    onChange={(theme) => commit({ theme })}
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.themeHint}
                  </p>
                </div>

                <div>
                  <FieldLabel>{messages.settings.languageTitle}</FieldLabel>
                  <SegmentedControl
                    label={messages.settings.languageTitle}
                    value={locale}
                    options={locales.map((value) => ({
                      value,
                      label: messages.settings.languageNames[value],
                    }))}
                    onChange={chooseLocale}
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.languageHint}
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          {active === "accessibility" ? (
            <section aria-labelledby="settings-accessibility">
              <h2
                id="settings-accessibility"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.accessibilityTitle}
              </h2>
              <div className="mt-4 space-y-2">
                <SwitchRow
                  titleId="settings-reduce-motion"
                  title={messages.settings.reduceMotionTitle}
                  hint={messages.settings.reduceMotionHint}
                  checked={settings.accessibility.reduceMotion}
                  onChange={(checked) =>
                    commit({ accessibility: { reduceMotion: checked } })
                  }
                />
                <SwitchRow
                  titleId="settings-reduce-transparency"
                  title={messages.settings.reduceTransparencyTitle}
                  hint={messages.settings.reduceTransparencyHint}
                  checked={settings.accessibility.reduceTransparency}
                  onChange={(checked) =>
                    commit({ accessibility: { reduceTransparency: checked } })
                  }
                />
                <SwitchRow
                  titleId="settings-haptics"
                  title={messages.settings.hapticsTitle}
                  hint={messages.settings.hapticsHint}
                  checked={settings.accessibility.haptics}
                  onChange={(checked) =>
                    commit({ accessibility: { haptics: checked } })
                  }
                />
                <SwitchRow
                  titleId="settings-auto-open-queue"
                  title={messages.settings.autoOpenQueueTitle}
                  hint={messages.settings.autoOpenQueueHint}
                  checked={settings.accessibility.autoOpenQueue}
                  onChange={(checked) =>
                    commit({ accessibility: { autoOpenQueue: checked } })
                  }
                />
              </div>
            </section>
          ) : null}

          {active === "video" ? (
            <section aria-labelledby="settings-video">
              <h2
                id="settings-video"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.videoTitle}
              </h2>
              <div className="mt-4 space-y-6">
                <div>
                  <FieldLabel>{messages.settings.videoQualityTitle}</FieldLabel>
                  <SegmentedControl
                    label={messages.settings.videoQualityTitle}
                    value={settings.video.quality}
                    options={VIDEO_QUALITIES.map((value) => ({
                      value,
                      label:
                        value === "max"
                          ? messages.settings.qualityMax
                          : messages.form.quality[qualityLabels[value]],
                    }))}
                    onChange={(value) => commit({ video: { quality: value } })}
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.videoQualityHint}
                  </p>
                </div>

                {showCodec ? (
                  <div>
                    <FieldLabel>{messages.settings.videoCodecTitle}</FieldLabel>
                    <SegmentedControl
                      label={messages.settings.videoCodecTitle}
                      value={settings.video.codec}
                      options={VIDEO_CODECS.map((value) => ({
                        value,
                        label:
                          messages.settings.codecNames[codecLabels[value]],
                      }))}
                      onChange={(value) => commit({ video: { codec: value } })}
                    />
                    <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                      {messages.settings.videoCodecHint}
                    </p>
                  </div>
                ) : null}

                {showContainer ? (
                  <div>
                    <FieldLabel>
                      {messages.settings.videoContainerTitle}
                    </FieldLabel>
                    <SegmentedControl
                      label={messages.settings.videoContainerTitle}
                      value={settings.video.container}
                      options={VIDEO_CONTAINERS.map((value) => ({
                        value,
                        label:
                          messages.settings.containerNames[
                            containerLabels[value]
                          ],
                      }))}
                      onChange={(value) =>
                        commit({ video: { container: value } })
                      }
                    />
                    <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                      {messages.settings.videoContainerHint}
                    </p>
                  </div>
                ) : null}

                {showConvertGif ? (
                  <SwitchRow
                    titleId="settings-convert-gif"
                    title={messages.settings.videoGifTitle}
                    hint={messages.settings.videoGifHint}
                    checked={settings.video.convertGif}
                    onChange={(checked) =>
                      commit({ video: { convertGif: checked } })
                    }
                  />
                ) : null}

                {showAllowH265 ? (
                  <SwitchRow
                    titleId="settings-allow-h265"
                    title={messages.settings.videoAllowH265Title}
                    hint={messages.settings.videoAllowH265Hint}
                    checked={settings.video.allowH265}
                    onChange={(checked) =>
                      commit({ video: { allowH265: checked } })
                    }
                  />
                ) : null}

                {showAdvancedNote ? (
                  <p className="font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.videoAdvancedUnavailable}
                  </p>
                ) : null}
              </div>
            </section>
          ) : null}

          {active === "audio" ? (
            <section aria-labelledby="settings-audio">
              <h2
                id="settings-audio"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.audioTitle}
              </h2>
              <div className="mt-4 space-y-6">
                <div>
                  <FieldLabel>{messages.settings.audioFormatTitle}</FieldLabel>
                  <SegmentedControl
                    label={messages.settings.audioFormatTitle}
                    value={settings.audio.format}
                    options={AUDIO_FORMATS.map((value) => ({
                      value,
                      label:
                        value === "best"
                          ? messages.settings.formatBest
                          : messages.form.format[formatLabels[value]],
                    }))}
                    onChange={(value) => commit({ audio: { format: value } })}
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.audioFormatHint}
                  </p>
                </div>
                <div>
                  <FieldLabel>{messages.settings.audioBitrateTitle}</FieldLabel>
                  <SegmentedControl
                    label={messages.settings.audioBitrateTitle}
                    value={settings.audio.bitrate}
                    disabled={bitrateDisabled}
                    options={AUDIO_BITRATES.map((value) => ({
                      value,
                      label: messages.form.bitrate[bitrateLabels[value]],
                    }))}
                    onChange={(value) => commit({ audio: { bitrate: value } })}
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {bitrateDisabled
                      ? messages.settings.audioBitrateUnavailable
                      : messages.settings.audioBitrateHint}
                  </p>
                </div>
                {showBetterAudio ? (
                  <SwitchRow
                    titleId="settings-better-audio"
                    title={messages.settings.audioBetterAudioTitle}
                    hint={messages.settings.audioBetterAudioHint}
                    checked={settings.audio.betterAudio}
                    onChange={(checked) =>
                      commit({ audio: { betterAudio: checked } })
                    }
                  />
                ) : null}
              </div>
            </section>
          ) : null}

          {active === "metadata" ? (
            <section aria-labelledby="settings-metadata">
              <h2
                id="settings-metadata"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.metadataTitle}
              </h2>
              <div className="mt-4">
                <SwitchRow
                  titleId="settings-metadata-enabled"
                  title={messages.settings.metadataEnabledTitle}
                  hint={messages.settings.metadataEnabledHint}
                  checked={settings.metadata.enabled}
                  onChange={(checked) =>
                    commit({ metadata: { enabled: checked } })
                  }
                />
              </div>
            </section>
          ) : null}

          {active === "saving" ? (
            <section aria-labelledby="settings-saving">
              <h2
                id="settings-saving"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.saveTitle}
              </h2>
              <div className="mt-4 space-y-6">
                <div>
                  <FieldLabel>{messages.settings.saveMethodTitle}</FieldLabel>
                  <SegmentedControl
                    label={messages.settings.saveMethodTitle}
                    value={settings.save.method}
                    options={SAVE_METHODS.map((value) => ({
                      value,
                      label:
                        messages.settings.saveMethods[saveMethodLabels[value]]
                          .label,
                    }))}
                    onChange={(value) => commit({ save: { method: value } })}
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {
                      messages.settings.saveMethods[
                        saveMethodLabels[settings.save.method]
                      ].hint
                    }{" "}
                    {messages.settings.saveFallbackNote}
                  </p>
                </div>
                {showAlwaysProxy ? (
                  <SwitchRow
                    titleId="settings-always-proxy"
                    title={messages.settings.alwaysProxyTitle}
                    hint={messages.settings.alwaysProxyHint}
                    checked={settings.save.alwaysProxy}
                    onChange={(checked) =>
                      commit({ save: { alwaysProxy: checked } })
                    }
                  />
                ) : null}
                <div>
                  <FieldLabel>{messages.settings.filenameStyleTitle}</FieldLabel>
                  <SegmentedControl
                    label={messages.settings.filenameStyleTitle}
                    value={settings.filename.style}
                    options={FILENAME_STYLES.map((value) => ({
                      value,
                      label:
                        messages.settings.filenameStyles[
                          filenameStyleLabels[value]
                        ].label,
                    }))}
                    onChange={(value) =>
                      commit({ filename: { style: value } })
                    }
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {
                      messages.settings.filenameStyles[
                        filenameStyleLabels[settings.filename.style]
                      ].hint
                    }
                  </p>
                  <div className="mt-3 space-y-3 rounded-xl border border-border px-4 py-3.5">
                    <div>
                      <p className="font-sans font-semibold text-sm text-muted-foreground">
                        {messages.settings.filenamePreviewVideo}
                      </p>
                      <p className="mt-1 break-all font-sans font-semibold text-base text-foreground">
                        {previews.video}
                      </p>
                    </div>
                    <div>
                      <p className="font-sans font-semibold text-sm text-muted-foreground">
                        {messages.settings.filenamePreviewAudio}
                      </p>
                      <p className="mt-1 break-all font-sans font-semibold text-base text-foreground">
                        {previews.audio}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          ) : null}

          {active === "subtitles" ? (
            <section aria-labelledby="settings-subtitles">
              <h2
                id="settings-subtitles"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.subtitlesTitle}
              </h2>
              <div className="mt-4">
                <label htmlFor="settings-subtitles-lang" className="block">
                  <FieldLabel>{messages.settings.subtitlesLangTitle}</FieldLabel>
                  <select
                    id="settings-subtitles-lang"
                    value={settings.subtitles.lang}
                    onChange={(event) =>
                      commit({
                        subtitles: {
                          lang: event.target.value as SubtitleSetting,
                        },
                      })
                    }
                    className={selectClass}
                  >
                    <option value="none">
                      {messages.settings.subtitlesNone}
                    </option>
                    {SUBTITLE_LANGS.map((value) => (
                      <option key={value} value={value}>
                        {subtitleLanguageLabel(value, locale)}
                      </option>
                    ))}
                  </select>
                </label>
                <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                  {messages.settings.subtitlesHint}
                </p>
                <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                  {messages.settings.subtitlesUnavailableNote}
                </p>
              </div>
            </section>
          ) : null}

          {active === "processing" ? (
            <section aria-labelledby="settings-processing">
              <h2
                id="settings-processing"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.processingTitle}
              </h2>
              <p className="mt-2 max-w-xl font-sans font-semibold text-base leading-5 text-muted-foreground">
                {messages.settings.processingHint}
              </p>
              <div className="mt-4 space-y-5">
                <div>
                  <FieldLabel>
                    {messages.settings.processingModeTitle}
                  </FieldLabel>
                  <SegmentedControl
                    label={messages.settings.processingModeTitle}
                    value={settings.processing.localProcessing}
                    options={LOCAL_PROCESSING_MODES.map((value) => ({
                      value,
                      label:
                        messages.settings.processingModes[
                          processingLabels[value]
                        ].label,
                    }))}
                    onChange={(value) =>
                      commit({
                        processing: { localProcessing: value },
                      })
                    }
                  />
                  <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {
                      messages.settings.processingModes[
                        processingLabels[settings.processing.localProcessing]
                      ].hint
                    }
                  </p>
                </div>
                <div className="space-y-2 rounded-xl border border-border px-4 py-3.5 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                  <p>{messages.settings.processingEngineNote}</p>
                  <p>{messages.settings.processingLimits}</p>
                  <p>{messages.settings.processingDeviceNote}</p>
                  <Link
                    href={`/${locale}/reparer`}
                    className="inline-flex min-h-6 items-center py-1 text-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                  >
                    {messages.settings.processingRepairLink}
                  </Link>
                </div>
              </div>
            </section>
          ) : null}

          {active === "advanced" ? (
            <section aria-labelledby="settings-advanced">
              <h2
                id="settings-advanced"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.settings.advancedTitle}
              </h2>
              <p className="mt-2 max-w-xl font-sans font-semibold text-base leading-5 text-muted-foreground">
                {messages.settings.advancedHint}
              </p>

              <div className="mt-5 space-y-6">
                <div>
                  <FieldLabel>{messages.settings.instanceTitle}</FieldLabel>
                  <p className="mb-3 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.instanceHint}
                  </p>
                  <SwitchRow
                    titleId="settings-custom-instance"
                    title={messages.settings.customInstanceTitle}
                    hint={messages.settings.customInstanceHint}
                    checked={settings.advanced.customInstance}
                    onChange={(checked) =>
                      commit({ advanced: { customInstance: checked } })
                    }
                  />

                  {settings.advanced.customInstance ? (
                    <div className="mt-3 space-y-3">
                      <div>
                        <label htmlFor="settings-instance-url" className="block">
                          <FieldLabel>
                            {messages.settings.instanceUrlTitle}
                          </FieldLabel>
                          <input
                            id="settings-instance-url"
                            type="url"
                            inputMode="url"
                            autoComplete="url"
                            spellCheck={false}
                            placeholder={messages.settings.instanceUrlPlaceholder}
                            value={settings.advanced.instanceUrl}
                            aria-invalid={instanceError ? true : undefined}
                            aria-describedby={
                              instanceError
                                ? "settings-instance-url-error"
                                : undefined
                            }
                            onChange={(event) =>
                              update({
                                advanced: {
                                  instanceUrl: event.target.value,
                                },
                              })
                            }
                            className={cn(
                              inputClass,
                              instanceError && "border-destructive",
                            )}
                          />
                        </label>
                        {instanceError ? (
                          <p
                            id="settings-instance-url-error"
                            role="alert"
                            className="mt-2 font-sans font-semibold text-sm leading-5 text-destructive"
                          >
                            {instanceError}
                          </p>
                        ) : null}
                      </div>

                      <SwitchRow
                        titleId="settings-use-access-key"
                        title={messages.settings.accessKeySwitchTitle}
                        hint={messages.settings.accessKeySwitchHint}
                        checked={settings.advanced.useAccessKey}
                        onChange={(checked) =>
                          commit({ advanced: { useAccessKey: checked } })
                        }
                      />

                      {settings.advanced.useAccessKey ? (
                        <div>
                          <label
                            htmlFor="settings-access-key"
                            className="block"
                          >
                            <FieldLabel>
                              {messages.settings.accessKeyValueTitle}
                            </FieldLabel>
                            <input
                              id="settings-access-key"
                              type="password"
                              autoComplete="off"
                              spellCheck={false}
                              placeholder={
                                messages.settings.accessKeyPlaceholder
                              }
                              value={settings.advanced.accessKey}
                              onChange={(event) =>
                                update({
                                  advanced: {
                                    accessKey: event.target.value,
                                  },
                                })
                              }
                              className={inputClass}
                            />
                          </label>
                          <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                            {messages.settings.accessKeyInfo}
                          </p>
                        </div>
                      ) : null}

                      <p className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/5 px-4 py-3.5 text-base leading-5 text-muted-foreground">
                        <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                          <AlertIcon className="mt-0.5 size-3.5 shrink-0 text-warning" />
                        </AnimatedIcon>
                        <span>{messages.settings.instanceWarning}</span>
                      </p>
                    </div>
                  ) : null}
                </div>

                <div>
                  <FieldLabel>{messages.settings.dataTitle}</FieldLabel>
                  <p className="mb-3 font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.dataHint}
                  </p>
                  {settings.advanced.useAccessKey ? (
                    <p className="mb-3 font-sans font-semibold text-sm leading-5 text-warning">
                      {messages.settings.exportKeyNote}
                    </p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => importRef.current?.click()}
                      className={actionButtonClass}
                    >
                      <AnimatedIcon animateOnHover animateOnTap animation="hover">
                        <PrequelUploadIcon className="size-4" />
                      </AnimatedIcon>
                      {messages.settings.import}
                    </button>
                    <button
                      type="button"
                      onClick={exportSettings}
                      className={actionButtonClass}
                    >
                      <AnimatedIcon animateOnHover animateOnTap animation="hover">
                        <PrequelDownloadIcon className="size-4" />
                      </AnimatedIcon>
                      {messages.settings.export}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPending("reset")}
                      className={dangerButtonClass}
                    >
                      <AnimatedIcon animateOnHover animateOnTap animation="hover">
                        <PrequelRefreshIcon className="size-4" />
                      </AnimatedIcon>
                      {messages.settings.reset}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPending("cache")}
                      className={dangerButtonClass}
                    >
                      <AnimatedIcon animateOnHover animateOnTap animation="hover">
                        <PrequelTrashIcon className="size-4" />
                      </AnimatedIcon>
                      {messages.settings.clearCache}
                    </button>
                  </div>
                  <input
                    ref={importRef}
                    type="file"
                    accept=".json,application/json"
                    aria-label={messages.settings.import}
                    data-testid="settings-import-input"
                    onChange={(event) => void onImportFile(event)}
                    className="sr-only"
                  />
                </div>

                <div className="rounded-xl border border-border px-4 py-3.5">
                  <p className="font-sans font-semibold text-sm leading-5 text-muted-foreground">
                    {messages.settings.technicalHint}
                  </p>
                  <Link
                    href={`/${locale}/infos-techniques`}
                    className="mt-2 inline-flex items-center gap-2 font-sans font-semibold text-sm text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground"
                  >
                    {messages.settings.technicalLink}
                  </Link>
                </div>
              </div>
            </section>
          ) : null}

          <p className="mt-8 border-t border-border pt-4 font-sans font-semibold text-sm leading-5 text-muted-foreground">
            {messages.settings.storageNote}
          </p>
        </div>
      </div>

      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open) setPending(null);
        }}
      >
        <DialogContent
          aria-labelledby="settings-confirm-title"
          closeLabel={messages.settings.cancel}
          overlayLabel={messages.settings.cancel}
        >
          <DialogTitle id="settings-confirm-title">
            {pending === "cache"
              ? messages.settings.clearCacheConfirm
              : messages.settings.resetConfirm}
          </DialogTitle>
          <DialogDescription>
            {pending === "cache"
              ? messages.settings.clearCacheConfirmHint
              : messages.settings.resetConfirmHint}
          </DialogDescription>
          <DialogFooter>
            <DialogClose className={actionButtonClass}>
              {messages.settings.cancel}
            </DialogClose>
            <button
              type="button"
              onClick={() => void confirmPending()}
              className={dangerButtonClass}
            >
              {messages.settings.confirm}
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
