"use client";

import { useEffect, useRef, useState, type DragEvent } from "react";

import { isFfmpegCancelled, runFfmpeg } from "@/lib/ffmpeg-client";
import {
  REMUX_TARGETS,
  isAudioFile,
  planRemux,
  type RemuxTarget,
} from "@/lib/local-processing";
import type { Locale } from "@/lib/locales";
import { cn } from "@/lib/utils";
import { Progress } from "./prequel/progress";
import { useToast } from "./prequel/toast";
import {
  AnimatedIcon,
  CloseIcon,
  FileAudioIcon,
  FileVideoIcon,
  PrequelDownloadIcon,
  PrequelPlayIcon,
  PrequelUploadIcon,
} from "./icons";
import { Spinner } from "./icons";

type JobStatus = "waiting" | "running" | "done" | "error" | "cancelled";
type Stage = "download" | "engine" | "process";

interface RemuxJob {
  id: string;
  file: File;
  status: JobStatus;
  stage?: Stage;
  progress?: number;
  resultUrl?: string;
  resultName?: string;
  error?: string;
}

const copy = {
  fr: {
    dropTitle: "Déposer des fichiers audio ou vidéo",
    dropHint: "ou cliquer pour choisir · 100 fichiers maximum",
    formats: "mp4, webm, mkv, mp3, m4a, ogg, opus, wav",
    target: "Format de sortie",
    run: "Réparer",
    rerun: "Réparer les fichiers en attente",
    cancel: "Annuler",
    clear: "Tout retirer",
    remove: "Retirer",
    download: "Télécharger",
    empty: "Aucun fichier pour l'instant.",
    invalid: "Seuls les fichiers audio et vidéo sont acceptés.",
    tooMany: "Maximum 100 fichiers : les suivants ont été ignorés.",
    local:
      "La réparation se fait dans votre navigateur. Le moteur ffmpeg (16 Mo, LGPL) est téléchargé à la première utilisation, puis libéré après une minute d'inactivité.",
    note: "Le débit est copié sans réencodage pour les conteneurs vidéo. Les sorties audio sont réencodées pour rester compatibles.",
    statuses: {
      waiting: "En attente",
      running: "En cours",
      done: "Terminé",
      error: "Échec",
      cancelled: "Annulé",
    },
    stages: {
      download: "Téléchargement",
      engine: "Chargement du moteur",
      process: "Réparation",
    },
    targets: {
      auto: "Automatique",
      mp4: "MP4",
      webm: "WebM",
      mkv: "MKV",
      mp3: "MP3",
      m4a: "M4A",
      ogg: "OGG",
      wav: "WAV",
    },
    cancelledNote: "Le traitement a été interrompu.",
    failed: "La réparation a échoué.",
  },
  en: {
    dropTitle: "Drop audio or video files",
    dropHint: "or click to choose · 100 files maximum",
    formats: "mp4, webm, mkv, mp3, m4a, ogg, opus, wav",
    target: "Output container",
    run: "Repair",
    rerun: "Repair the waiting files",
    cancel: "Cancel",
    clear: "Remove all",
    remove: "Remove",
    download: "Download",
    empty: "No files yet.",
    invalid: "Only audio and video files are accepted.",
    tooMany: "Maximum 100 files: the rest were ignored.",
    local:
      "The repair happens in your browser. The ffmpeg engine (16 MB, LGPL) is downloaded on first use, then released after a minute of inactivity.",
    note: "Streams are copied without re-encoding for video containers. Audio-only outputs are re-encoded to stay compatible.",
    statuses: {
      waiting: "Waiting",
      running: "In progress",
      done: "Done",
      error: "Failed",
      cancelled: "Cancelled",
    },
    stages: {
      download: "Downloading",
      engine: "Loading the engine",
      process: "Repairing",
    },
    targets: {
      auto: "Automatic",
      mp4: "MP4",
      webm: "WebM",
      mkv: "MKV",
      mp3: "MP3",
      m4a: "M4A",
      ogg: "OGG",
      wav: "WAV",
    },
    cancelledNote: "Processing was interrupted.",
    failed: "The repair failed.",
  },
} as const;

const ACCEPTED_EXTENSIONS = new Set([
  "mp4",
  "m4v",
  "webm",
  "mkv",
  "mov",
  "mp3",
  "m4a",
  "aac",
  "ogg",
  "opus",
  "wav",
  "flac",
]);

function extensionOf(name: string): string {
  const match = /\.([A-Za-z0-9]{1,8})$/.exec(name);
  return match ? match[1].toLowerCase() : "";
}

function accepted(file: File): boolean {
  if (file.type.startsWith("audio/") || file.type.startsWith("video/")) {
    return true;
  }
  return ACCEPTED_EXTENSIONS.has(extensionOf(file.name));
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  if (bytes < 1024 * 1024 * 1024) {
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  }
  return `${(bytes / 1024 / 1024 / 1024).toFixed(1)} GB`;
}

function makeId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `repair-${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

export function RepairTool({ locale }: { locale: Locale }) {
  const t = copy[locale];
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const jobsRef = useRef<RemuxJob[]>([]);
  const [jobs, setJobs] = useState<RemuxJob[]>([]);
  const [target, setTarget] = useState<RemuxTarget>("auto");
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  function patchJob(id: string, patch: Partial<RemuxJob>) {
    setJobs((current) =>
      current.map((job) => (job.id === id ? { ...job, ...patch } : job)),
    );
  }

  function addFiles(list: FileList | File[]) {
    const files = Array.from(list);
    const acceptedFiles = files.filter(accepted);
    if (acceptedFiles.length === 0) {
      toast({ title: t.invalid, tone: "destructive" });
      return;
    }
    if (acceptedFiles.length < files.length) {
      toast({ title: t.invalid, tone: "destructive" });
    }

    const room = Math.max(0, 100 - jobs.length);
    if (acceptedFiles.length > room) {
      toast({ title: t.tooMany, tone: "destructive" });
    }
    const next = acceptedFiles.slice(0, room).map((file) => ({
      id: makeId(),
      file,
      status: "waiting" as const,
    }));
    setJobs((current) => [...current, ...next].slice(0, 100));
  }

  function removeJob(id: string) {
    const job = jobsRef.current.find((item) => item.id === id);
    if (job?.resultUrl) URL.revokeObjectURL(job.resultUrl);
    setJobs((current) => current.filter((item) => item.id !== id));
  }

  function clearAll() {
    abortRef.current?.abort();
    for (const job of jobsRef.current) {
      if (job.resultUrl) URL.revokeObjectURL(job.resultUrl);
    }
    setJobs([]);
  }

  async function runOne(job: RemuxJob, signal: AbortSignal, output: RemuxTarget) {
    try {
      const plan = planRemux(
        { name: job.file.name, mime: job.file.type },
        output,
      );
      patchJob(job.id, {
        status: "running",
        stage: "download",
        progress: 0,
        error: undefined,
      });

      const data = await job.file.arrayBuffer();
      if (signal.aborted) throw new DOMException("Aborted", "AbortError");

      const extension = extensionOf(job.file.name) || "bin";
      const blob = await runFfmpeg({
        inputs: [{ name: `input.${extension}`, data }],
        args: plan.args,
        outputName: plan.outputName,
        mime: plan.mime,
        signal,
        onProgress: (stage, ratio) => {
          patchJob(job.id, {
            stage,
            progress: stage === "engine" ? ratio * 0.5 : 0.5 + ratio * 0.5,
          });
        },
      });

      const url = URL.createObjectURL(blob);
      patchJob(job.id, {
        status: "done",
        progress: 1,
        stage: undefined,
        resultUrl: url,
        resultName: plan.filename,
      });
    } catch (error) {
      if (isFfmpegCancelled(error)) {
        patchJob(job.id, {
          status: "cancelled",
          stage: undefined,
          progress: undefined,
          error: t.cancelledNote,
        });
        return;
      }
      patchJob(job.id, {
        status: "error",
        stage: undefined,
        progress: undefined,
        error: error instanceof Error ? error.message : t.failed,
      });
    }
  }

  async function runAll() {
    if (busy) return;
    const pending = jobs.filter((job) => job.status !== "done");
    if (pending.length === 0) return;

    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);

    for (const job of pending) {
      if (controller.signal.aborted) break;
      await runOne(job, controller.signal, target);
    }

    if (controller.signal.aborted) {
      setJobs((current) =>
        current.map((job) =>
          job.status === "waiting" || job.status === "running"
            ? {
                ...job,
                status: "cancelled",
                stage: undefined,
                progress: undefined,
                error: t.cancelledNote,
              }
            : job,
        ),
      );
    }

    abortRef.current = null;
    setBusy(false);
  }

  function cancel() {
    abortRef.current?.abort();
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setDragging(false);
    if (event.dataTransfer?.files?.length) addFiles(event.dataTransfer.files);
  }

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      for (const job of jobsRef.current) {
        if (job.resultUrl) URL.revokeObjectURL(job.resultUrl);
      }
    };
  }, []);

  const pending = jobs.some((job) => job.status !== "done");

  return (
    <div data-testid="repair-tool" className="mt-8 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div className="space-y-4">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            "rounded-xl border border-dashed px-6 py-10 text-center transition-colors",
            dragging
              ? "border-foreground/60 bg-accent"
              : "border-border",
          )}
        >
          <span className="mx-auto flex size-11 items-center justify-center rounded-lg border border-border text-muted-foreground">
            <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
              <PrequelUploadIcon className="size-6" />
            </AnimatedIcon>
          </span>
          <p className="mt-4 font-sans font-semibold text-sm text-foreground">
            {t.dropTitle}
          </p>
          <p className="mt-1 font-sans font-semibold text-sm text-muted-foreground">
            {t.dropHint}
          </p>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="mt-4 inline-flex h-9 items-center justify-center rounded-lg bg-foreground px-4 font-sans font-semibold text-sm text-background transition-colors hover:bg-foreground/90"
          >
            {t.dropTitle}
          </button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="audio/*,video/*,.mp4,.webm,.mkv,.mov,.mp3,.m4a,.ogg,.opus,.wav,.flac"
            className="sr-only"
            data-testid="repair-input"
            onChange={(event) => {
              if (event.target.files) addFiles(event.target.files);
              event.target.value = "";
            }}
          />
          <p className="mt-4 font-sans font-semibold text-sm leading-5 text-muted-foreground">
            {t.formats}
          </p>
        </div>

        <p className="font-sans font-semibold text-sm leading-5 text-muted-foreground">
          {t.local}
        </p>
      </div>

      <div className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="block">
            <span className="mb-2 block font-sans font-semibold text-sm text-muted-foreground">
              {t.target}
            </span>
            <select
              value={target}
              onChange={(event) => setTarget(event.target.value as RemuxTarget)}
              disabled={busy}
              className="rounded-xl border border-border bg-card px-3.5 py-2.5 font-sans font-semibold text-sm text-foreground outline-none focus:border-foreground/50 disabled:opacity-60"
            >
              {REMUX_TARGETS.map((value) => (
                <option key={value} value={value}>
                  {t.targets[value]}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-2">
            {busy ? (
              <button
                type="button"
                onClick={cancel}
                className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-3 font-sans font-semibold text-sm text-foreground transition-colors hover:bg-accent"
              >
                <AnimatedIcon animateOnHover animateOnTap animation="hover">
                  <CloseIcon className="size-4" />
                </AnimatedIcon>
                {t.cancel}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void runAll()}
                disabled={!pending}
                className="inline-flex h-9 items-center gap-2 rounded-lg bg-foreground px-3 font-sans font-semibold text-sm text-background transition-colors hover:bg-foreground/90 disabled:pointer-events-none disabled:opacity-50"
              >
                <AnimatedIcon animateOnHover animateOnTap animation="hover">
                  <PrequelPlayIcon className="size-4" />
                </AnimatedIcon>
                {jobs.some((job) => job.status === "error")
                  ? t.rerun
                  : t.run}
              </button>
            )}
            {jobs.length > 0 && !busy ? (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex h-9 items-center rounded-lg border border-border bg-card px-3 font-sans font-semibold text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                {t.clear}
              </button>
            ) : null}
          </div>
        </div>

        <p className="font-sans font-semibold text-sm leading-5 text-muted-foreground">
          {t.note}
        </p>

        {jobs.length === 0 ? (
          <p className="rounded-xl border border-border px-4 py-6 text-center font-sans font-semibold text-base text-muted-foreground">
            {t.empty}
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border">
            {jobs.map((job) => {
              const Icon = isAudioFile(job.file.name, job.file.type)
                ? FileAudioIcon
                : FileVideoIcon;
              const stage = job.stage ? t.stages[job.stage] : null;
              return (
                <li key={job.id} className="px-4 py-3">
                  <div className="flex items-start gap-3">
                    <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border text-muted-foreground">
                      {job.status === "running" ? (
                        <Spinner className="size-3.5" />
                      ) : (
                        <AnimatedIcon
                          animateOnView
                          animateOnViewOnce
                          animation="hover"
                        >
                          <Icon className="size-3.5" />
                        </AnimatedIcon>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-sans font-semibold text-sm text-foreground">
                        {job.resultName ?? job.file.name}
                      </p>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 font-sans font-semibold text-sm text-muted-foreground">
                        <span>{t.statuses[job.status]}</span>
                        {stage ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{stage}</span>
                          </>
                        ) : null}
                        <span aria-hidden="true">·</span>
                        <span>{formatSize(job.file.size)}</span>
                      </p>
                      {job.status === "running" &&
                      typeof job.progress === "number" ? (
                        <Progress
                          value={Math.round(job.progress * 100)}
                          className="mt-2 h-1.5"
                          aria-label={stage ?? t.statuses.running}
                        />
                      ) : null}
                      {job.error ? (
                        <p className="mt-1 line-clamp-2 font-sans font-semibold text-sm leading-5 text-destructive">
                          {job.error}
                        </p>
                      ) : null}
                      {job.status === "done" && job.resultUrl ? (
                        <a
                          href={job.resultUrl}
                          download={job.resultName}
                          className="mt-2 inline-flex items-center gap-1.5 font-sans font-semibold text-sm text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
                        >
                          <AnimatedIcon
                            animateOnHover
                            animateOnTap
                            animation="hover"
                          >
                            <PrequelDownloadIcon className="size-4" />
                          </AnimatedIcon>
                          {t.download}
                        </a>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeJob(job.id)}
                      disabled={job.status === "running"}
                      aria-label={t.remove}
                      title={t.remove}
                      className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
                    >
                      <AnimatedIcon
                        animateOnHover
                        animateOnTap
                        animation="hover"
                      >
                        <CloseIcon className="size-4" />
                      </AnimatedIcon>
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
