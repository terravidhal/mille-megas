export type FfmpegStage = "engine" | "process";

export interface FfmpegInput {
  name: string;
  data: ArrayBuffer;
}

export interface FfmpegRequest {
  inputs: FfmpegInput[];
  args: string[];
  outputName: string;
  mime: string;
  signal?: AbortSignal;
  onProgress?: (stage: FfmpegStage, ratio: number) => void;
}

export class FfmpegCancelledError extends Error {
  constructor() {
    super("Local processing was cancelled.");
    this.name = "AbortError";
  }
}

export class FfmpegError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "FfmpegError";
  }
}

export function isFfmpegCancelled(error: unknown): boolean {
  return (
    error instanceof FfmpegCancelledError ||
    (error instanceof DOMException && error.name === "AbortError") ||
    (error instanceof Error && error.name === "AbortError")
  );
}

const WORKER_URL = "/ffmpeg/worker.js";
const IDLE_TERMINATE_MS = 45_000;

let worker: Worker | null = null;
let idleTimer: ReturnType<typeof setTimeout> | null = null;
let chain: Promise<unknown> = Promise.resolve();

function ensureWorker(): Worker {
  if (worker) return worker;
  if (typeof Worker === "undefined") {
    throw new FfmpegError("This browser cannot run the local engine.");
  }
  worker = new Worker(WORKER_URL);
  return worker;
}

function clearIdle() {
  if (idleTimer !== null) {
    clearTimeout(idleTimer);
    idleTimer = null;
  }
}

function terminateWorker() {
  clearIdle();
  if (worker) {
    worker.terminate();
    worker = null;
  }
}

function armIdle() {
  clearIdle();
  idleTimer = setTimeout(terminateWorker, IDLE_TERMINATE_MS);
}

function makeId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `job-${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

function runNow(request: FfmpegRequest): Promise<Blob> {
  if (request.signal?.aborted) {
    return Promise.reject(new FfmpegCancelledError());
  }

  const target = ensureWorker();
  const id = makeId();
  clearIdle();

  return new Promise<Blob>((resolve, reject) => {
    let settled = false;

    function finish() {
      settled = true;
      request.signal?.removeEventListener("abort", onAbort);
      if (target === worker) armIdle();
    }

    function fail(error: Error) {
      if (settled) return;
      finish();
      reject(error);
    }

    function onAbort() {
      if (settled) return;
      settled = true;
      clearIdle();
      target.removeEventListener("message", onMessage);
      target.removeEventListener("error", onError);
      request.signal?.removeEventListener("abort", onAbort);
      terminateWorker();
      reject(new FfmpegCancelledError());
    }

    function onMessage(event: MessageEvent) {
      const data = event.data as
        | { type: "progress"; id: string; stage: FfmpegStage; ratio: number }
        | { type: "done"; id: string; bytes: ArrayBuffer }
        | { type: "error"; id: string; message: string }
        | null;

      if (!data || data.id !== id) return;

      if (data.type === "progress") {
        request.onProgress?.(data.stage, data.ratio);
        return;
      }

      if (data.type === "done") {
        if (settled) return;
        finish();
        resolve(new Blob([data.bytes], { type: request.mime }));
        return;
      }

      fail(new FfmpegError(data.message || "Local processing failed."));
    }

    function onError() {
      fail(new FfmpegError("The local engine stopped unexpectedly."));
      terminateWorker();
    }

    target.addEventListener("message", onMessage);
    target.addEventListener("error", onError);
    request.signal?.addEventListener("abort", onAbort, { once: true });

    const transfer = request.inputs.map((input) => input.data);
    target.postMessage(
      {
        type: "job",
        id,
        inputs: request.inputs.map((input) => ({
          name: input.name,
          data: input.data,
        })),
        args: request.args,
        outputName: request.outputName,
      },
      transfer,
    );
  });
}

// Jobs are serialized: one worker is reused, so the 16 MiB core is compiled
// once until the worker goes idle. Cancelling terminates it and frees memory.
export function runFfmpeg(request: FfmpegRequest): Promise<Blob> {
  const result = chain.then(() => runNow(request));
  chain = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export function releaseFfmpeg(): void {
  terminateWorker();
}
