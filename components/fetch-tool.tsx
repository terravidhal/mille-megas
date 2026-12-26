"use client";

import Link from "next/link";
import { motion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

import { requestMedia, type ApiResponse } from "@/lib/api";
import { extractLinks, type BatchLinks } from "@/lib/batch";
import { fillTemplate } from "@/lib/format";
import { formatSize, isClearlyLighter } from "@/lib/size";
import { AuthError, SessionManager, isAuthRetryableCode } from "@/lib/auth";
import {
  resolveApiError,
  resolveAuthError,
  resolveTransportError,
  serviceClosedError,
  validationError,
  type UiError,
} from "@/lib/errors";
import type { Locale } from "@/lib/locales";
import type { Messages } from "@/lib/messages";
import { readPrefill } from "@/lib/prefill";
import { pulse } from "@/lib/haptics";
import { isFfmpegCancelled } from "@/lib/ffmpeg-client";
import { customInstanceFromSettings } from "@/lib/instance";
import {
  LocalProcessingError,
  runLocalProcessing,
} from "@/lib/local-processing";
import {
  buildRequestBody,
  type FetchMode,
  type RequestBody,
} from "@/lib/request";
import {
  browserCapabilities,
  browserSaveHandlers,
  performSave,
  resolveSaveAction,
  triggerBrowserDownload,
  type SaveAction,
  type SaveCapabilities,
  type SaveTarget,
} from "@/lib/save";
import { analyzeUrl } from "@/lib/services";
import { requestTurnstileToken } from "@/lib/turnstile";
import { cn } from "@/lib/utils";
import { useQueue, type QueueStatus } from "./queue-provider";
import { useSettings } from "./settings-provider";
import { BatchPanel } from "./batch-panel";
import { PickerResult } from "./picker-result";
import { SaveActionIcon } from "./save-control";
import { DropTray } from "./drop-tray";
import { SaveDialog } from "./save-dialog";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "./prequel/dialog";
import { useToast } from "./prequel/toast";
import { toastSpring, useReduceMotion } from "./prequel/motion";
import {
  AlertIcon,
  AnimatedIcon,
  ArrowDownIcon,
  AudioIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  DownloadIcon,
  HelpIcon,
  InfoIcon,
  LinkIcon,
  MuteIcon,
  ShareIcon,
  VideoIcon,
} from "./icons";

type Phase = "idle" | "loading" | "success" | "error";
type CopyState = "idle" | "copied" | "failed";

const REQUEST_TIMEOUT_MS = 30_000;
// The API forgets a file after 90 seconds: ask again shortly before that.
const FRESH_MS = 75_000;

type ReadyFile = Extract<ApiResponse, { status: "tunnel" | "redirect" }>;
type Lighter = "loading" | "none" | ReadyFile | null;

const EDITABLE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);

function isEditable(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (EDITABLE_TAGS.has(target.tagName)) return true;
  return target.isContentEditable;
}

function isControl(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (target.tagName === "BUTTON" || target.tagName === "A") return true;
  return Boolean(
    target.closest(
      "button, a, [role='button'], [role='link'], [role='tab'], [role='radio']",
    ),
  );
}

export function FetchTool({
  locale,
  messages,
  intro,
  children,
}: {
  locale: Locale;
  messages: Messages;
  intro?: ReactNode;
  children?: ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const downloadRef = useRef<HTMLAnchorElement>(null);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const sessionRef = useRef<SessionManager | null>(null);
  const prefillDone = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const objectUrlRef = useRef<string | null>(null);
  const runRef = useRef<(input: string) => Promise<void>>(async () => {});
  const liveRef = useRef({
    phase: "idle" as Phase,
    url: "",
    result: null as Extract<
      ApiResponse,
      { status: "tunnel" | "redirect" }
    > | null,
    picker: null as Extract<ApiResponse, { status: "picker" }> | null,
    loading: false,
    helpOpen: false,
  });
  const handlersRef = useRef({
    run: runRef.current,
    clearUrl: () => {},
    download: () => {},
    openHelp: () => {},
  });
  const { settings } = useSettings();
  const reduceMotion = useReduceMotion();
  const {
    add: addQueueItem,
    update: updateQueueItem,
    requestOpen: requestQueueOpen,
    registerCancel,
  } = useQueue();
  const { toast } = useToast();
  const [phase, setPhase] = useState<Phase>("idle");
  const [mode, setMode] = useState<FetchMode>("auto");
  const [url, setUrl] = useState("");
  const [helpOpen, setHelpOpen] = useState(false);
  const [several, setSeveral] = useState(false);
  const [batch, setBatch] = useState<(BatchLinks & { id: number }) | null>(
    null,
  );
  const [lighter, setLighter] = useState<Lighter>(null);
  const bodyRef = useRef<RequestBody | null>(null);
  const readyAtRef = useRef(0);
  const quality = settings.video.quality;
  const format = settings.audio.format;
  const bitrate = settings.audio.bitrate;
  const [result, setResult] = useState<
    Extract<ApiResponse, { status: "tunnel" | "redirect" }> | null
  >(null);
  const [picker, setPicker] = useState<
    Extract<ApiResponse, { status: "picker" }> | null
  >(null);
  const [error, setError] = useState<UiError | null>(null);
  const [copyState, setCopyState] = useState<CopyState>("idle");
  const [localResult, setLocalResult] = useState(false);
  const [capabilities] = useState<SaveCapabilities>(() =>
    browserCapabilities(),
  );
  const [saveDialogTarget, setSaveDialogTarget] = useState<SaveTarget | null>(
    null,
  );

  const loading = phase === "loading";
  const saveAction = resolveSaveAction(settings.save.method, capabilities);
  const resultSaveAction = localResult ? "download" : saveAction;

  const modes = [
    {
      value: "auto" as const,
      label: messages.form.modes.auto.label,
      hint: messages.form.modes.auto.hint,
      Icon: VideoIcon,
    },
    {
      value: "audio" as const,
      label: messages.form.modes.audio.label,
      hint: messages.form.modes.audio.hint,
      Icon: AudioIcon,
    },
    {
      value: "mute" as const,
      label: messages.form.modes.mute.label,
      hint: messages.form.modes.mute.hint,
      Icon: MuteIcon,
    },
  ];

  function fail(
    next: UiError,
    queueId?: string,
    queueStatus?: QueueStatus,
  ) {
    setError(
      next.statusLink
        ? {
            ...next,
            action: {
              href: `/${locale}/statut`,
              label: messages.errors.statusAction,
            },
          }
        : next,
    );
    setResult(null);
    setPicker(null);
    setLocalResult(false);
    setPhase("error");
    if (queueId) {
      pulse(
        next.tone === "notice" ? "tap" : "error",
        settings.accessibility.haptics,
      );
      updateQueueItem(queueId, {
        status:
          queueStatus ?? (next.tone === "notice" ? "notice" : "error"),
        message: next.title,
        progress: undefined,
        stage: undefined,
      });
    }
  }

  function revokeResultUrl() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  }

  function localError(caught: LocalProcessingError): UiError {
    switch (caught.code) {
      case "gif":
        return {
          title: messages.states.localGifTitle,
          message: messages.states.localGifMessage,
          tone: "notice",
        };
      case "too-large":
        return {
          title: messages.states.localTooLargeTitle,
          message: messages.states.localTooLargeMessage,
          tone: "notice",
        };
      case "download":
        return {
          title: messages.states.localDownloadFailedTitle,
          message: messages.states.localDownloadFailedMessage,
          tone: "error",
        };
      case "engine":
        return {
          title: messages.states.localEngineFailedTitle,
          message: messages.states.localEngineFailedMessage,
          tone: "error",
        };
      default:
        return {
          title: messages.states.localUnsupportedTitle,
          message: messages.states.localUnsupportedMessage,
          tone: "notice",
        };
    }
  }

  async function processLocally(
    response: Extract<ApiResponse, { status: "local-processing" }>,
    queueId: string,
  ) {
    if (settings.processing.localProcessing === "disabled") {
      fail(
        {
          title: messages.states.localTitle,
          message: messages.states.localMessage,
          tone: "notice",
          action: {
            href: `/${locale}/reglages`,
            label: messages.states.localAction,
          },
        },
        queueId,
      );
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    registerCancel(queueId, () => controller.abort());
    updateQueueItem(queueId, { progress: 0, stage: "download" });

    try {
      const result = await runLocalProcessing(response, {
        signal: controller.signal,
        onStage: (stage) => updateQueueItem(queueId, { stage }),
        onProgress: (ratio) => updateQueueItem(queueId, { progress: ratio }),
      });

      revokeResultUrl();
      const url = URL.createObjectURL(result.blob);
      objectUrlRef.current = url;

      setResult({
        status: "tunnel",
        url,
        filename: result.filename,
        size: result.blob.size,
      });
      setPicker(null);
      setLocalResult(true);
      setPhase("success");
      updateQueueItem(queueId, {
        status: "success",
        filename: result.filename,
        progress: 1,
        stage: undefined,
      });
      pulse("success", settings.accessibility.haptics);
    } catch (caught) {
      if (isFfmpegCancelled(caught) || controller.signal.aborted) {
        fail(
          {
            title: messages.states.cancelledTitle,
            message: messages.states.cancelledMessage,
            tone: "notice",
          },
          queueId,
          "cancelled",
        );
        return;
      }

      if (caught instanceof LocalProcessingError) {
        fail(localError(caught), queueId);
        return;
      }

      fail(
        {
          title: messages.states.localEngineFailedTitle,
          message: messages.states.localEngineFailedMessage,
          tone: "error",
        },
        queueId,
      );
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      registerCancel(queueId, null);
    }
  }

  function getSession(): SessionManager {
    if (!sessionRef.current) {
      sessionRef.current = new SessionManager({
        getTurnstileToken: async (sitekey) => {
          const container = turnstileRef.current;
          if (!container) throw new AuthError("turnstile_unavailable");
          return requestTurnstileToken(container, sitekey, {
            language: locale,
          });
        },
      });
    }

    return sessionRef.current;
  }

  async function fetchWithSession(body: RequestBody): Promise<ApiResponse> {
    const direct = customInstanceFromSettings(settings);
    if (direct) {
      return requestMedia(body, {
        direct,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    }

    const session = getSession();
    const token = await session.getToken();
    const response = await requestMedia(body, {
      token,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (
      response.status === "error" &&
      isAuthRetryableCode(response.error?.code)
    ) {
      session.invalidate();
      const renewed = await session.getToken({ force: true });
      return requestMedia(body, {
        token: renewed,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    }

    return response;
  }

  function bodyFor(link: string, service: string, inBatch = false) {
    return buildRequestBody({
      url: link,
      mode,
      quality,
      format,
      bitrate,
      filenameStyle: settings.filename.style,
      subtitleLang: settings.subtitles.lang,
      metadataEnabled: settings.metadata.enabled,
      service,
      codec: settings.video.codec,
      container: settings.video.container,
      allowH265: settings.video.allowH265,
      convertGif: settings.video.convertGif,
      betterAudio: settings.audio.betterAudio,
      // In a list, every file must come as an attachment from our own API.
      alwaysProxy: inBatch || settings.save.alwaysProxy,
      localProcessing: inBatch
        ? "disabled"
        : settings.processing.localProcessing,
    });
  }

  function startBatch(text: string): boolean {
    const found = extractLinks(text);
    if (found.links.length < 2) return false;
    clearUrl();
    setBatch({ ...found, id: Date.now() });
    return true;
  }

  // Asks for the smallest usable picture and keeps it only when it is clearly
  // lighter: many services hold a single version of each video.
  async function findLighter() {
    const body = bodyRef.current;
    if (!body || !result || !("videoQuality" in body)) return;
    setLighter("loading");
    try {
      const response = await fetchWithSession({ ...body, videoQuality: "360" });
      if (bodyRef.current !== body) return;
      setLighter(
        (response.status === "tunnel" || response.status === "redirect") &&
          isClearlyLighter(response.size, result.size)
          ? response
          : "none",
      );
      readyAtRef.current = Math.min(readyAtRef.current, Date.now());
    } catch {
      if (bodyRef.current === body) setLighter("none");
    }
  }

  // A link kept on screen for too long is dead: fetch a new one, then save it.
  async function saveAgain(light: boolean) {
    const body = bodyRef.current;
    if (!body) return;
    try {
      const response = await fetchWithSession(
        light ? ({ ...body, videoQuality: "360" } as RequestBody) : body,
      );
      if (bodyRef.current !== body) return;
      if (response.status !== "tunnel" && response.status !== "redirect") {
        if (response.status === "error") {
          fail(resolveApiError(messages, response.error));
        }
        return;
      }
      if (light) setLighter(response);
      else setResult(response);
      triggerBrowserDownload(response);
    } catch (caught) {
      fail(
        caught instanceof AuthError
          ? resolveAuthError(messages, caught)
          : resolveTransportError(messages, caught),
      );
    }
  }

  function onDownloadClick(event: MouseEvent, light = false) {
    if (localResult || Date.now() - readyAtRef.current < FRESH_MS) return;
    event.preventDefault();
    void saveAgain(light);
  }

  async function run(rawInput: string) {
    if (startBatch(rawInput)) return;
    const analysis = analyzeUrl(rawInput);

    if (analysis.kind === "empty") {
      fail(validationError(messages, "empty"));
      inputRef.current?.focus();
      return;
    }
    if (analysis.kind === "invalid") {
      fail(validationError(messages, "invalid"));
      inputRef.current?.focus();
      return;
    }
    if (analysis.kind === "closed") {
      fail(serviceClosedError(messages, analysis.service));
      return;
    }
    if (analysis.kind === "unsupported") {
      fail(validationError(messages, "unsupported"));
      inputRef.current?.focus();
      return;
    }

    abortRef.current?.abort();
    revokeResultUrl();
    const queueId = addQueueItem({
      url: analysis.url,
      service: analysis.service,
      mode,
    });
    if (settings.accessibility.autoOpenQueue) requestQueueOpen();

    setBatch(null);
    setLighter(null);
    setPhase("loading");
    setError(null);
    setResult(null);
    setPicker(null);
    setLocalResult(false);
    setCopyState("idle");

    try {
      const body = bodyFor(analysis.url, analysis.service);

      const response = await fetchWithSession(body);

      if (response.status === "tunnel" || response.status === "redirect") {
        bodyRef.current = body;
        readyAtRef.current = Date.now();
        setResult(response);
        setPicker(null);
        setPhase("success");
        updateQueueItem(queueId, {
          status: "success",
          filename: response.filename,
        });
        pulse("success", settings.accessibility.haptics);
        return;
      }

      if (response.status === "error") {
        fail(
          resolveApiError(messages, response.error, analysis.service),
          queueId,
        );
        return;
      }

      if (response.status === "local-processing") {
        await processLocally(response, queueId);
        return;
      }

      if (response.status === "picker") {
        const count = response.picker?.length ?? 0;
        if (count === 0 && !response.audio) {
          fail(
            {
              title: messages.errors.emptyMediaTitle,
              message: messages.errors.emptyMediaMessage,
              tone: "error",
            },
            queueId,
          );
          return;
        }
        setResult(null);
        setPicker(response);
        setPhase("success");
        updateQueueItem(queueId, {
          status: "success",
          filename: messages.picker.title,
        });
        pulse("success", settings.accessibility.haptics);
        return;
      }
    } catch (caught) {
      if (caught instanceof AuthError) {
        fail(resolveAuthError(messages, caught), queueId);
        return;
      }
      fail(resolveTransportError(messages, caught), queueId);
    }
  }

  useEffect(() => {
    runRef.current = run;
    liveRef.current = { phase, url, result, picker, loading, helpOpen };
    handlersRef.current = {
      run,
      clearUrl,
      download: downloadResult,
      openHelp: () => setHelpOpen(true),
    };
  });

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      const state = liveRef.current;
      const target = event.target;

      if (event.key === "Escape") {
        // The help dialog owns its own Escape handling and focus restoration.
        if (state.helpOpen || state.loading) return;
        if (
          !state.url &&
          !state.result &&
          !state.picker &&
          state.phase !== "error"
        ) {
          return;
        }
        event.preventDefault();
        handlersRef.current.clearUrl();
        return;
      }

      if (state.helpOpen) return;

      const editable = isEditable(target);
      const control = isControl(target);

      if (event.key === "/" && !editable) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
        return;
      }

      if (event.key === "?") {
        if (editable) return;
        event.preventDefault();
        handlersRef.current.openHelp();
        return;
      }

      if (event.key === "Enter") {
        if (editable || control || state.loading || state.phase === "success") {
          return;
        }
        event.preventDefault();
        if (!state.url.trim()) {
          inputRef.current?.focus();
          return;
        }
        void handlersRef.current.run(state.url);
        return;
      }

      if (event.key.toLowerCase() === "d") {
        if (editable || control || state.loading || !state.result) return;
        event.preventDefault();
        handlersRef.current.download();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (prefillDone.current) return;
    prefillDone.current = true;

    // Keep a value the visitor typed or the browser autofilled before React
    // hydrated: a controlled input must not erase it on its first render.
    const typedBeforeHydration = inputRef.current?.value ?? "";
    if (typedBeforeHydration.trim()) {
      setUrl(typedBeforeHydration);
      return;
    }

    const shared = readPrefill(window.location.href);
    if (!shared) return;

    const start = runRef.current;
    queueMicrotask(() => {
      setUrl(shared);
      void start(shared);
    });

    const current = new URL(window.location.href);
    current.searchParams.delete("u");
    current.hash = "";
    window.history.replaceState(null, "", current.pathname + current.search);
  }, []);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (several && !startBatch(url)) {
      const [only] = extractLinks(url).links;
      if (!only) {
        toast({ title: messages.batch.none, tone: "destructive" });
        return;
      }
      setUrl(only.url);
      setSeveral(false);
      void run(only.url);
      return;
    }
    if (several) return;
    void run(url);
  }

  function updateUrl(next: string) {
    setUrl(next);
    if (phase === "success" || phase === "error") {
      revokeResultUrl();
      setPhase("idle");
      setResult(null);
      setPicker(null);
      setLocalResult(false);
      setError(null);
      setCopyState("idle");
    }
  }

  function clearUrl() {
    revokeResultUrl();
    setBatch(null);
    setLighter(null);
    setUrl("");
    setResult(null);
    setPicker(null);
    setLocalResult(false);
    setError(null);
    setCopyState("idle");
    setPhase("idle");
    inputRef.current?.focus();
  }

  async function pasteAndRun() {
    if (loading) return;

    let text: string;
    try {
      if (!navigator.clipboard?.readText) throw new Error("unavailable");
      text = (await navigator.clipboard.readText()).trim();
    } catch {
      toast({
        title: messages.form.clipboardUnavailable,
        tone: "destructive",
      });
      inputRef.current?.focus();
      return;
    }

    if (!text) {
      toast({ title: messages.form.clipboardEmpty, tone: "destructive" });
      inputRef.current?.focus();
      return;
    }

    if (startBatch(text)) return;
    updateUrl(text);
    await run(text);
  }

  async function copyLink() {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.url);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  async function runSave(target: SaveTarget, action: SaveAction) {
    const outcome = await performSave(
      target,
      action,
      browserSaveHandlers(),
    );

    switch (outcome) {
      case "ask":
        setSaveDialogTarget(target);
        break;
      case "error":
        setSaveDialogTarget(target);
        toast({ title: messages.states.save.failed, tone: "destructive" });
        break;
      case "copied":
        toast({
          title: messages.states.save.copied,
          tone: "success",
          duration: 1800,
        });
        break;
      case "shared":
        toast({
          title: messages.states.save.shared,
          tone: "success",
          duration: 1800,
        });
        break;
      case "cancelled":
        toast({ title: messages.states.save.cancelled });
        break;
      default:
        break;
    }
  }

  function activateSave(target: SaveTarget) {
    void runSave(target, saveAction);
  }

  function chooseSave(action: Exclude<SaveAction, "ask">) {
    const target = saveDialogTarget;
    setSaveDialogTarget(null);
    if (target) void runSave(target, action);
  }

  function downloadResult() {
    if (!result) return;
    if (downloadRef.current) {
      downloadRef.current.click();
      return;
    }
    void runSave(
      { url: result.url, filename: result.filename },
      saveAction,
    );
  }

  function reset() {
    revokeResultUrl();
    setBatch(null);
    setLighter(null);
    setUrl("");
    setResult(null);
    setPicker(null);
    setLocalResult(false);
    setError(null);
    setCopyState("idle");
    setPhase("idle");
    inputRef.current?.focus();
  }

  const buttonLabel =
    phase === "loading"
      ? messages.form.submitting
      : phase === "success"
        ? messages.form.ready
        : phase === "error" && !error?.paused
          ? messages.form.retry
          : messages.form.submit;

  const liveMessage =
    phase === "loading"
      ? messages.states.loadingMessage
      : phase === "success"
        ? picker
          ? messages.picker.title
          : messages.states.successTitle
        : "";

  const shortcutRows = [
    { key: messages.shortcuts.keys.focus, label: messages.shortcuts.focus },
    { key: messages.shortcuts.keys.launch, label: messages.shortcuts.launch },
    {
      key: messages.shortcuts.keys.download,
      label: messages.shortcuts.download,
    },
    { key: messages.shortcuts.keys.clear, label: messages.shortcuts.clear },
    { key: messages.shortcuts.keys.help, label: messages.shortcuts.help },
  ];

  const primarySaveLabel =
    saveAction === "share"
      ? messages.states.save.share
      : saveAction === "copy"
        ? messages.states.save.copy
        : saveAction === "ask"
          ? messages.states.save.ask
          : messages.states.download;

  return (
    <div
      className="grid w-full grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-x-14"
      data-locale={locale}
      data-mode={mode}
      data-phase={phase}
    >
      <div className="min-w-0 lg:self-end">
        {intro}
      <form
        ref={formRef}
        onSubmit={onSubmit}
        aria-busy={loading}
        noValidate
        className="w-full"
      >
        <div className="rounded-2xl border-2 border-input bg-card transition-colors focus-within:border-primary">
        {several ? (
          <>
            <label htmlFor="media-urls" className="sr-only">
              {messages.batch.label}
            </label>
            <textarea
              id="media-urls"
              rows={5}
              autoFocus
              spellCheck={false}
              autoComplete="off"
              placeholder={messages.batch.placeholder}
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              className="block w-full resize-y rounded-2xl bg-transparent px-4 py-4 text-base font-semibold text-foreground outline-none placeholder:text-muted-foreground"
            />
          </>
        ) : (
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground"
          >
            <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
              <LinkIcon className="size-4.5" />
            </AnimatedIcon>
          </span>
          <label htmlFor="media-url" className="sr-only">
            {messages.form.urlLabel}
          </label>
          <input
            ref={inputRef}
            id="media-url"
            name="url"
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            enterKeyHint="go"
            placeholder={messages.form.urlPlaceholder}
            value={url}
            disabled={loading}
            onChange={(event) => updateUrl(event.target.value)}
            onPaste={(event) => {
              // A one-line field would glue several pasted links together.
              if (startBatch(event.clipboardData.getData("text"))) {
                event.preventDefault();
              }
            }}
            aria-describedby="media-url-hint"
            aria-keyshortcuts="/"
            className={cn(
              "h-[72px] w-full rounded-2xl bg-transparent pl-12 text-lg font-bold text-foreground outline-none placeholder:font-semibold placeholder:text-muted-foreground focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-70",
              url ? "pr-40" : "pr-32",
            )}
          />
          <div className="absolute right-2 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {url ? (
              <button
                type="button"
                onClick={clearUrl}
                disabled={loading}
                aria-label={messages.form.clear}
                aria-keyshortcuts="Escape"
                title={messages.form.clear}
                className="flex size-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
              >
                <AnimatedIcon animateOnHover animateOnTap animation="hover">
                  <CloseIcon className="size-4" />
                </AnimatedIcon>
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void pasteAndRun()}
              disabled={loading}
              title={messages.form.pasteHint}
              className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-4 font-sans font-bold text-base text-foreground transition-colors hover:border-primary hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50"
            >
              <AnimatedIcon animateOnHover animateOnTap animation="tap">
                <ArrowDownIcon className="size-4 text-primary" />
              </AnimatedIcon>
              {messages.form.paste}
            </button>
          </div>
        </div>
        )}

        <div className="flex flex-wrap items-center gap-2 border-t border-border p-2">
          <fieldset className="min-w-0">
            <legend className="sr-only">{messages.form.modeLegend}</legend>
            <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto">
              {modes.map(({ value, label, hint, Icon }) => {
                const active = mode === value;
                return (
                  <label
                    key={value}
                    title={hint}
                    className={cn(
                      "relative flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-2 font-sans font-semibold text-base transition-colors",
                      active
                        ? "bg-accent text-foreground"
                        : "text-muted-foreground hover:text-foreground",
                      loading && "pointer-events-none opacity-60",
                    )}
                  >
                    <input
                      type="radio"
                      name="mode"
                      value={value}
                      checked={active}
                      onChange={() => setMode(value)}
                      disabled={loading}
                      className="sr-only"
                    />
                    <AnimatedIcon animateOnHover animateOnTap animation="hover">
                      <Icon className="size-3.5" />
                    </AnimatedIcon>
                    <span>{label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

        <button
          type="submit"
          disabled={loading || phase === "success"}
          aria-keyshortcuts="Enter"
          className="inline-flex h-12 min-w-[13rem] flex-1 items-center justify-center gap-2.5 rounded-xl bg-primary px-5 font-sans font-extrabold text-base text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-80"
        >
          <AnimatedIcon
            animate={loading}
            loop
            loopDelay={250}
            animation="loop"
            animateOnHover={!loading}
            animateOnTap={!loading}
          >
            {loading ? (
              <ArrowDownIcon className="size-5" />
            ) : phase === "success" ? (
              <CheckIcon className="size-5" />
            ) : phase === "error" ? (
              <AlertIcon className="size-5" />
            ) : (
              <ArrowDownIcon className="size-5" />
            )}
          </AnimatedIcon>
          {several ? messages.batch.submit : buttonLabel}
        </button>
        </div>
        </div>

        <button
          type="button"
          onClick={() => {
            clearUrl();
            setSeveral((current) => !current);
          }}
          disabled={loading}
          className="mt-2 inline-flex min-h-11 items-center font-sans font-semibold text-base text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground disabled:opacity-50"
        >
          {several ? messages.batch.close : messages.batch.open}
        </button>

        <div className="mt-1 flex items-center justify-between gap-3 pointer-coarse:hidden">
          <p
            id="media-url-hint"
            className="font-sans font-semibold text-sm leading-5 text-muted-foreground"
          >
            {messages.shortcuts.hint}
          </p>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label={messages.shortcuts.open}
            aria-keyshortcuts="?"
            title={messages.shortcuts.open}
            className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <AnimatedIcon animateOnHover animateOnTap animation="hover">
              <HelpIcon className="size-3.5" />
            </AnimatedIcon>
          </button>
        </div>

        <span
          data-testid="fetch-state"
          data-state={phase}
          className="sr-only"
        >
          {messages.form.state[phase]}
        </span>
        <div ref={turnstileRef} className="mt-3" data-testid="turnstile" />

        <p role="status" aria-live="polite" className="sr-only">
          {liveMessage}
        </p>
      </form>
      </div>

      <DropTray messages={messages} empty={phase === "idle" && !batch} settled={phase === "success" || phase === "error" || batch !== null}>
      {batch && phase === "idle" ? (
        <BatchPanel
          key={batch.id}
          links={batch.links}
          dropped={batch.dropped}
          locale={locale}
          messages={messages}
          request={(link, service) =>
            fetchWithSession(bodyFor(link, service, true))
          }
          onDone={reset}
        />
      ) : null}
      {loading && (
        <div
          data-testid="loading-state"
          className="flex flex-col items-center gap-4 text-center font-sans font-bold text-lg text-foreground"
        >
          <AnimatedIcon
            animate
            loop
            loopDelay={220}
            animation="loop"
            className="inline-flex text-primary"
          >
            <ArrowDownIcon className="size-9" />
          </AnimatedIcon>
          {messages.states.loadingMessage}
        </div>
      )}

      {phase === "success" && result && (
        <motion.section
          aria-labelledby="result-title"
          initial={
            reduceMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.99 }
          }
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={reduceMotion ? { duration: 0.2 } : toastSpring}
          className="w-full"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-success">
              <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                <CheckIcon className="size-4" />
              </AnimatedIcon>
            </span>
            <div className="min-w-0">
              <h2
                id="result-title"
                className="font-sans font-semibold text-base text-foreground"
              >
                {messages.states.successTitle}
              </h2>
              <p className="mt-1 font-sans font-semibold text-base text-muted-foreground">
                {messages.states.successMessage}
              </p>
            </div>
          </div>

          <p className="mt-4 break-all rounded-md border border-border bg-background px-3 py-2 font-sans font-semibold text-base text-foreground">
            {result.filename}
          </p>
          {result.size ? (
            <p
              data-testid="file-size"
              className="mt-2 font-sans font-semibold text-base text-muted-foreground"
            >
              {fillTemplate(
                result.sizeEstimated
                  ? messages.states.sizeAbout
                  : messages.states.size,
                { size: formatSize(result.size, locale) },
              )}
            </p>
          ) : null}

          {localResult ? (
            <p className="mt-3 flex items-start gap-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
              <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
              </AnimatedIcon>
              {messages.states.localResultNote}
            </p>
          ) : null}

          <div className="mt-4 flex flex-col gap-2">
            {resultSaveAction === "download" ? (
              <a
                ref={downloadRef}
                href={result.url}
                download={result.filename}
                rel="noreferrer"
                onClick={(event) => onDownloadClick(event)}
                aria-keyshortcuts="D"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-sans font-bold text-base text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <AnimatedIcon animateOnHover animateOnTap animation="hover">
                  <DownloadIcon className="size-4" />
                </AnimatedIcon>
                {messages.states.download}
              </a>
            ) : (
              <button
                type="button"
                onClick={() =>
                  activateSave({
                    url: result.url,
                    filename: result.filename,
                  })
                }
                aria-keyshortcuts="D"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-sans font-bold text-base text-primary-foreground transition-colors hover:bg-primary/90"
              >
                <SaveActionIcon
                  action={resultSaveAction}
                  className="size-4"
                />
                {primarySaveLabel}
              </button>
            )}
            {lighter !== null && typeof lighter === "object" && lighter.size ? (
              <a
                href={lighter.url}
                download={lighter.filename}
                rel="noreferrer"
                onClick={(event) => onDownloadClick(event, true)}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-primary bg-card px-4 py-2.5 font-sans font-bold text-base text-foreground transition-colors hover:bg-accent"
              >
                <DownloadIcon className="size-4" />
                {messages.states.lighterReady} ({formatSize(lighter.size, locale)})
              </a>
            ) : mode !== "audio" && !localResult && result.size && lighter !== "none" ? (
              <button
                type="button"
                onClick={() => void findLighter()}
                disabled={lighter === "loading"}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 font-sans font-semibold text-base text-foreground transition-colors hover:bg-accent disabled:opacity-70"
              >
                {lighter === "loading"
                  ? messages.states.lighterLoading
                  : messages.states.lighter}
              </button>
            ) : null}
            {lighter === "none" ? (
              <p
                role="status"
                className="py-1 text-center font-sans font-semibold text-sm text-muted-foreground"
              >
                {messages.states.lighterNone}
              </p>
            ) : null}
            {resultSaveAction !== "copy" && !localResult ? (
              <button
                type="button"
                onClick={() => void copyLink()}
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card px-4 py-2.5 font-sans font-semibold text-base text-foreground transition-colors hover:bg-accent"
              >
                <AnimatedIcon animateOnHover animateOnTap animation="hover">
                  <CopyIcon className="size-4" />
                </AnimatedIcon>
                {copyState === "copied"
                  ? messages.states.copied
                  : messages.states.copyLink}
              </button>
            ) : null}
          </div>

          {resultSaveAction === "share" ? (
            <p className="mt-3 flex items-start gap-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
              <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                <ShareIcon className="mt-0.5 size-3.5 shrink-0" />
              </AnimatedIcon>
              {messages.states.save.shareNote}
            </p>
          ) : null}

          {copyState === "failed" && (
            <p className="mt-2 font-sans font-semibold text-sm text-destructive">
              {messages.states.copyFailed}
            </p>
          )}

          {result.status === "redirect" && (
            <p className="mt-3 flex items-start gap-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
              <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
              </AnimatedIcon>
              {messages.states.redirectNote}
            </p>
          )}

          <button
            type="button"
            onClick={reset}
            className="mt-4 inline-flex min-h-6 items-center py-1 font-sans font-semibold text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
          >
            {messages.states.newLink}
          </button>
        </motion.section>
      )}

      {phase === "success" && picker && (
        <PickerResult
          items={picker.picker ?? []}
          audio={picker.audio}
          audioFilename={picker.audioFilename}
          action={saveAction}
          messages={messages}
          onActivate={activateSave}
          onDone={reset}
        />
      )}

      {phase === "error" && error && (
        <div
          role="alert"
          className="w-full"
        >
          <div className="flex items-start gap-3">
            <span
              className={
                error.tone === "notice"
                  ? "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground"
                  : "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-destructive/50 text-destructive"
              }
            >
              {error.tone === "notice" ? (
                <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                  <InfoIcon className="size-4" />
                </AnimatedIcon>
              ) : (
                <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                  <AlertIcon className="size-4" />
                </AnimatedIcon>
              )}
            </span>
            <div className="min-w-0">
              <h2 className="font-sans font-semibold text-base text-foreground">
                {error.title}
              </h2>
              <p className="mt-1 font-sans font-semibold text-base leading-5 text-muted-foreground">
                {error.message}
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            {error.action ? (
              <Link
                href={error.action.href}
                className="inline-flex h-9 items-center justify-center rounded-lg border border-border bg-card px-4 font-sans font-semibold text-sm text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
              >
                {error.action.label}
              </Link>
            ) : null}
            <button
              type="button"
              onClick={reset}
              className="inline-flex min-h-6 items-center py-1 font-sans font-semibold text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
            >
              {messages.states.newLink}
            </button>
          </div>
        </div>
      )}

      </DropTray>

      <div className="min-w-0 lg:self-start">{children}</div>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent
          aria-labelledby="shortcuts-title"
          closeLabel={messages.shortcuts.close}
          overlayLabel={messages.shortcuts.close}
        >
          <DialogTitle id="shortcuts-title">
            {messages.shortcuts.title}
          </DialogTitle>
          <DialogDescription>{messages.shortcuts.intro}</DialogDescription>
          <dl className="mt-4 space-y-2">
            {shortcutRows.map(({ key, label }) => (
              <div
                key={label}
                className="flex items-center justify-between gap-4"
              >
                <dt className="text-sm text-foreground">{label}</dt>
                <dd>
                  <kbd className="inline-flex min-w-8 items-center justify-center rounded-md border border-border bg-secondary px-2 py-0.5 font-mono font-normal text-sm text-foreground">
                    {key}
                  </kbd>
                </dd>
              </div>
            ))}
          </dl>
          <DialogFooter>
            <DialogClose className="inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-4 font-sans font-semibold text-base text-background transition-colors hover:bg-foreground/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
              {messages.shortcuts.close}
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <SaveDialog
        target={saveDialogTarget}
        capabilities={capabilities}
        messages={messages}
        onClose={() => setSaveDialogTarget(null)}
        onChoose={chooseSave}
      />
    </div>
  );
}
