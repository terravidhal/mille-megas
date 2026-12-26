import type { ApiResponse } from "./api";
import {
  runFfmpeg,
  type FfmpegInput,
  type FfmpegStage,
} from "./ffmpeg-client";
import {
  DEFAULT_LOCAL_PROCESSING,
  LOCAL_PROCESSING_MODES,
  type LocalProcessingMode,
} from "./request";

export {
  DEFAULT_LOCAL_PROCESSING,
  LOCAL_PROCESSING_MODES,
  type LocalProcessingMode,
};

export type LocalResponse = Extract<
  ApiResponse,
  { status: "local-processing" }
>;

export const REMUX_TARGETS = [
  "auto",
  "mp4",
  "webm",
  "mkv",
  "mp3",
  "m4a",
  "ogg",
  "wav",
] as const;
export type RemuxTarget = (typeof REMUX_TARGETS)[number];

export const MAX_LOCAL_BYTES = 1_500_000_000;

const VIDEO_TARGETS = new Set<RemuxTarget>(["mp4", "webm", "mkv"]);
const AUDIO_TARGETS = new Set<RemuxTarget>(["mp3", "m4a", "ogg", "wav"]);
const AUDIO_EXTENSIONS = new Set(["mp3", "m4a", "aac", "ogg", "opus", "wav", "flac"]);

const EXTENSION_MIME: Record<string, string> = {
  mp4: "video/mp4",
  m4v: "video/mp4",
  webm: "video/webm",
  mkv: "video/x-matroska",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
  ogg: "audio/ogg",
  opus: "audio/ogg",
  wav: "audio/wav",
  srt: "application/x-subrip",
  vtt: "text/vtt",
};

const MIME_EXTENSION: Record<string, string> = {
  "video/mp4": "mp4",
  "video/webm": "webm",
  "video/x-matroska": "mkv",
  "audio/mpeg": "mp3",
  "audio/mp4": "m4a",
  "audio/ogg": "ogg",
  "audio/wav": "wav",
  "audio/x-wav": "wav",
  "image/jpeg": "jpg",
  "image/png": "png",
  "application/x-subrip": "srt",
  "text/vtt": "vtt",
};

const AUDIO_ENCODERS: Record<string, string> = {
  mp3: "libmp3lame",
  m4a: "aac",
  mp4: "aac",
  aac: "aac",
  ogg: "libvorbis",
  opus: "libopus",
  wav: "pcm_s16le",
};

export type LocalProcessingErrorCode =
  | "unsupported"
  | "gif"
  | "hls"
  | "missing"
  | "too-large"
  | "download"
  | "engine";

export class LocalProcessingError extends Error {
  readonly code: LocalProcessingErrorCode;

  constructor(code: LocalProcessingErrorCode, message: string) {
    super(message);
    this.name = "LocalProcessingError";
    this.code = code;
  }
}

export type LocalPlan =
  | {
      kind: "ffmpeg";
      tunnels: string[];
      args: string[];
      outputName: string;
      filename: string;
      mime: string;
    }
  | {
      kind: "download";
      url: string;
      filename: string;
      mime: string;
    }
  | {
      kind: "unsupported";
      reason: LocalProcessingErrorCode;
    };

export interface RemuxPlan {
  args: string[];
  outputName: string;
  filename: string;
  mime: string;
  reencoded: boolean;
}

export class RemuxError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "RemuxError";
  }
}

function extensionOf(name: string): string {
  const match = /\.([A-Za-z0-9]{1,8})$/.exec(name.trim());
  return match ? match[1].toLowerCase() : "";
}

function mimeForExtension(extension: string, fallback: string): string {
  return EXTENSION_MIME[extension] ?? fallback;
}

export function sanitizeInternalName(value: string, fallback: string): string {
  const base = value.replace(/\\/g, "/").split("/").pop() ?? "";
  const cleaned = base
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9._-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[._-]+/, "")
    .slice(0, 80);
  return cleaned || fallback;
}

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function metadataArgs(
  metadata: { title?: string; artist?: string; album?: string } | undefined,
): string[] {
  if (!metadata) return [];
  const args: string[] = [];
  if (metadata.title) args.push("-metadata", `title=${metadata.title}`);
  if (metadata.artist) args.push("-metadata", `artist=${metadata.artist}`);
  if (metadata.album) args.push("-metadata", `album=${metadata.album}`);
  return args;
}

function audioEncoder(format: string): string | null {
  return AUDIO_ENCODERS[format] ?? null;
}

function audioArgs(
  format: string,
  bitrate: string | undefined,
  copy: boolean,
): string[] | null {
  if (copy) return ["-c:a", "copy"];
  const encoder = audioEncoder(format);
  if (!encoder) return null;
  const args = ["-c:a", encoder];
  if (format !== "wav" && bitrate) {
    args.push("-b:a", `${bitrate}k`);
  }
  return args;
}

export function outputExtension(response: LocalResponse): string {
  const name = response.output?.filename ?? "";
  const extension = extensionOf(name);
  if (extension) return extension;
  const mime = response.output?.type ?? "";
  return MIME_EXTENSION[mime] ?? "mp4";
}

export function planLocalProcessing(response: LocalResponse): LocalPlan {
  const tunnels = (response.tunnel ?? []).filter(isHttpUrl);
  const type = response.type ?? "remux";
  const filename =
    response.output?.filename?.trim() ||
    `mille-megas.${outputExtension(response)}`;
  const extension = extensionOf(filename) || outputExtension(response);
  const mime =
    response.output?.type || mimeForExtension(extension, "video/mp4");
  const outputName = sanitizeInternalName(filename, `output.${extension}`);

  if (type === "proxy") {
    if (tunnels.length < 1) return { kind: "unsupported", reason: "missing" };
    return { kind: "download", url: tunnels[0], filename, mime };
  }

  if (response.isHLS) return { kind: "unsupported", reason: "hls" };
  if (type === "gif") return { kind: "unsupported", reason: "gif" };
  if (tunnels.length < 1) return { kind: "unsupported", reason: "missing" };

  const hasSubtitle = Boolean(response.output?.subtitles) && tunnels.length >= 2;
  const metadata = metadataArgs(response.output?.metadata);

  if (type === "merge") {
    if (tunnels.length < 2) return { kind: "unsupported", reason: "missing" };
    const inputs = [tunnels[0], tunnels[1]];
    if (hasSubtitle && tunnels.length >= 3) inputs.push(tunnels[2]);
    const args = ["-map", "0:v:0?", "-map", "1:a:0?"];
    const copy = response.audio?.copy !== false;
    const audio = audioArgs(
      response.audio?.format ?? extension,
      response.audio?.bitrate,
      copy,
    );
    if (!audio) return { kind: "unsupported", reason: "unsupported" };
    args.push("-c:v", "copy", ...audio, ...metadata);
    if (hasSubtitle) {
      args.push("-map", "2:s:0?");
      args.push("-c:s", extension === "mp4" ? "mov_text" : "copy");
    }
    if (extension === "mp4") args.push("-movflags", "+faststart");
    return { kind: "ffmpeg", tunnels: inputs, args, outputName, filename, mime };
  }

  if (type === "mute") {
    return {
      kind: "ffmpeg",
      tunnels: [tunnels[0]],
      args: ["-map", "0:v:0?", "-an", "-c", "copy", ...metadata],
      outputName,
      filename,
      mime,
    };
  }

  if (type === "audio") {
    const format = response.audio?.format ?? extension;
    const audio = audioArgs(format, response.audio?.bitrate, response.audio?.copy === true);
    if (!audio) return { kind: "unsupported", reason: "unsupported" };
    return {
      kind: "ffmpeg",
      tunnels: [tunnels[0]],
      args: ["-map", "0:a:0?", "-vn", ...audio, ...metadata],
      outputName,
      filename,
      mime,
    };
  }

  const inputs = [tunnels[0]];
  const args = ["-map", "0"];
  if (hasSubtitle) {
    inputs.push(tunnels[1]);
    args.push("-map", "1:s:0?");
  }
  args.push("-c", "copy", ...metadata);
  if (hasSubtitle && extension === "mp4") {
    args.push("-c:s", "mov_text");
  }
  if (extension === "mp4") args.push("-movflags", "+faststart");
  return { kind: "ffmpeg", tunnels: inputs, args, outputName, filename, mime };
}

export function isAudioFile(name: string, mime: string): boolean {
  if (mime.startsWith("audio/")) return true;
  if (mime.startsWith("video/")) return false;
  return AUDIO_EXTENSIONS.has(extensionOf(name));
}

export function planRemux(
  input: { name: string; mime: string },
  target: RemuxTarget,
): RemuxPlan {
  const audioOnly = isAudioFile(input.name, input.mime);
  const sourceExtension = extensionOf(input.name);
  const resolved: RemuxTarget =
    target === "auto"
      ? audioOnly
        ? sourceExtension === "m4a" || sourceExtension === "aac"
          ? "m4a"
          : sourceExtension === "ogg" || sourceExtension === "opus"
            ? "ogg"
            : sourceExtension === "wav"
              ? "wav"
              : "mp3"
        : "mp4"
      : target;

  const base = input.name.replace(/\.[^./\\]+$/, "") || "fichier";
  const fallback = `fichier.${resolved === "m4a" ? "m4a" : resolved}`;
  const outputName = sanitizeInternalName(`${base}.${resolved}`, fallback);
  const filename = `${base}.${resolved}`;
  const mime = mimeForExtension(resolved, "application/octet-stream");

  if (VIDEO_TARGETS.has(resolved)) {
    const args = ["-map", "0", "-c", "copy"];
    if (resolved === "mp4") args.push("-movflags", "+faststart");
    return { args, outputName, filename, mime, reencoded: false };
  }

  if (AUDIO_TARGETS.has(resolved)) {
    const encoder = audioEncoder(resolved);
    if (!encoder) throw new RemuxError("Unsupported audio target.");
    const args = ["-vn", "-map", "0:a:0", "-c:a", encoder, "-map_metadata", "0"];
    if (resolved !== "wav") args.push("-b:a", "192k");
    return { args, outputName, filename, mime, reencoded: true };
  }

  throw new RemuxError("Unsupported remux target.");
}

export interface DownloadedFile {
  data: ArrayBuffer;
  mime: string;
  extension: string;
}

export interface DownloadOptions {
  signal?: AbortSignal;
  onProgress?: (ratio: number) => void;
  maxBytes?: number;
}

function guessExtension(mime: string, fallback: string): string {
  return MIME_EXTENSION[mime.split(";")[0].trim()] ?? fallback;
}

export async function downloadTunnel(
  url: string,
  options: DownloadOptions = {},
): Promise<DownloadedFile> {
  const max = options.maxBytes ?? MAX_LOCAL_BYTES;
  const response = await fetch(url, {
    signal: options.signal,
    cache: "no-store",
    credentials: "omit",
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) {
    throw new LocalProcessingError(
      "download",
      `Could not download the media (HTTP ${response.status}).`,
    );
  }

  const mime = response.headers.get("content-type") ?? "application/octet-stream";
  const declared = Number(response.headers.get("content-length")) || 0;
  if (declared > max) {
    throw new LocalProcessingError("too-large", "This file is too large for the local engine.");
  }

  const extension = guessExtension(mime, "bin");

  if (!response.body) {
    const data = await response.arrayBuffer();
    if (data.byteLength > max) {
      throw new LocalProcessingError("too-large", "This file is too large for the local engine.");
    }
    options.onProgress?.(1);
    return { data, mime, extension };
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;
  let last = 0;

  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    received += value.byteLength;
    if (received > max) {
      await reader.cancel();
      throw new LocalProcessingError("too-large", "This file is too large for the local engine.");
    }
    chunks.push(value);
    const now = Date.now();
    if (now - last > 120) {
      last = now;
      if (declared > 0) options.onProgress?.(received / declared);
    }
  }

  const data = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk, offset);
    offset += chunk.byteLength;
  }
  options.onProgress?.(1);
  return { data: data.buffer, mime, extension };
}

export interface LocalProcessingOptions {
  signal?: AbortSignal;
  onStage?: (stage: FfmpegStage | "download") => void;
  onProgress?: (ratio: number) => void;
}

export interface LocalProcessingResult {
  blob: Blob;
  filename: string;
}

export async function runLocalProcessing(
  response: LocalResponse,
  options: LocalProcessingOptions = {},
): Promise<LocalProcessingResult> {
  const plan = planLocalProcessing(response);

  if (plan.kind === "unsupported") {
    throw new LocalProcessingError(plan.reason, "This media cannot be processed locally.");
  }

  if (plan.kind === "download") {
    options.onStage?.("download");
    const file = await downloadTunnel(plan.url, {
      signal: options.signal,
      onProgress: options.onProgress,
    });
    return {
      blob: new Blob([file.data], { type: plan.mime }),
      filename: plan.filename,
    };
  }

  const files: FfmpegInput[] = [];
  for (let index = 0; index < plan.tunnels.length; index += 1) {
    options.onStage?.("download");
    const downloaded = await downloadTunnel(plan.tunnels[index], {
      signal: options.signal,
      onProgress: (ratio) =>
        options.onProgress?.((index + ratio) / plan.tunnels.length),
    });
    files.push({
      name: `input-${index}.${downloaded.extension}`,
      data: downloaded.data,
    });
  }

  const blob = await runFfmpeg({
    inputs: files,
    args: plan.args,
    outputName: plan.outputName,
    mime: plan.mime,
    signal: options.signal,
    onProgress: (stage, ratio) => {
      options.onStage?.(stage);
      options.onProgress?.(
        stage === "engine" ? ratio * 0.5 : 0.5 + ratio * 0.5,
      );
    },
  });

  return { blob, filename: plan.filename };
}
