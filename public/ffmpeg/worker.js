/*! Self-hosted FFmpeg core: LGPL-2.1-or-later.
 *  See /ffmpeg/licenses/ and /ffmpeg/licenses/version.txt.
 *  This worker never talks to a third-party server: it loads the core and the
 *  wasm module from the same origin, only when the first job is posted.
 */
"use strict";

const CORE_URL = new URL("ffmpeg-core.js", self.location.href).href;
const WASM_URL = new URL("ffmpeg-core.wasm", self.location.href).href;
const WASM_BYTES = 16663588;
const PROGRESS_LINE =
  /^(frame|fps|stream_\d+_\d+_q|bitrate|total_size|out_time_us|out_time_ms|out_time|dup_frames|drop_frames|speed|progress)=/;

importScripts(CORE_URL);

let compiled = null;
let currentId = null;
let duration = 0;
let tail = [];
let lastPost = 0;
let queue = Promise.resolve();

function post(message, transfer) {
  self.postMessage(message, transfer || []);
}

function postProgress(stage, ratio) {
  const now = Date.now();
  if (now - lastPost < 150 && ratio < 1) return;
  lastPost = now;
  post({
    type: "progress",
    id: currentId,
    stage,
    ratio: Math.max(0, Math.min(1, ratio)),
  });
}

function stderrLine(text) {
  if (currentId === null) return;
  if (!PROGRESS_LINE.test(text)) {
    tail.push(text);
    if (tail.length > 80) tail.shift();
  }

  const durationMatch = text.match(
    /Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/,
  );
  if (durationMatch && !duration) {
    duration =
      Number(durationMatch[1]) * 3600 +
      Number(durationMatch[2]) * 60 +
      Number(durationMatch[3]);
  }

  let seconds = -1;
  const us = text.match(/^out_time_us=(\d+)/);
  if (us) seconds = Number(us[1]) / 1e6;
  const clock = text.match(/time=(\d+):(\d+):(\d+(?:\.\d+)?)/);
  if (clock) {
    seconds =
      Number(clock[1]) * 3600 +
      Number(clock[2]) * 60 +
      Number(clock[3]);
  }

  if (seconds >= 0 && duration > 0) {
    postProgress("process", seconds / duration);
  }
  if (/^progress=end/.test(text)) postProgress("process", 1);
}

async function readWasm() {
  const response = await fetch(WASM_URL, { cache: "force-cache" });
  if (!response.ok) {
    throw new Error(`Could not load the local engine (HTTP ${response.status}).`);
  }
  const total =
    Number(response.headers.get("content-length")) || WASM_BYTES;

  if (!response.body) {
    const buffer = await response.arrayBuffer();
    postProgress("engine", 1);
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks = [];
  let received = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    received += value.byteLength;
    postProgress("engine", received / total);
  }

  const bytes = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  postProgress("engine", 1);
  return bytes.buffer;
}

async function ensureCompiled() {
  if (compiled) return compiled;
  const buffer = await readWasm();
  compiled = await WebAssembly.compile(buffer);
  return compiled;
}

function instantiate(coreModule) {
  return new Promise((resolve, reject) => {
    createFFmpegCore({
      locateFile: (name) => new URL(name, self.location.href).href,
      print: () => {},
      printErr: stderrLine,
      instantiateWasm(imports, receive) {
        WebAssembly.instantiate(coreModule, imports).then(
          (instance) => receive(instance, coreModule),
          reject,
        );
        return {};
      },
    }).then(resolve, reject);
  });
}

function safeName(value) {
  return typeof value === "string" && /^[A-Za-z0-9._-]{1,80}$/.test(value);
}

function tailMessage() {
  const text = tail.slice(-4).join(" ").trim();
  return text ? `: ${text}` : "";
}

async function run(data) {
  currentId = data.id;
  duration = 0;
  tail = [];
  lastPost = 0;

  try {
    if (typeof data.id !== "string") throw new Error("Missing job id.");
    if (!Array.isArray(data.inputs) || data.inputs.length === 0) {
      throw new Error("Missing input files.");
    }
    if (!Array.isArray(data.args)) throw new Error("Missing FFmpeg arguments.");
    if (!safeName(data.outputName)) throw new Error("Invalid output name.");

    for (const input of data.inputs) {
      if (!input || !safeName(input.name)) {
        throw new Error("Invalid input name.");
      }
    }

    const coreModule = await ensureCompiled();
    let instance = await instantiate(coreModule);

    for (const input of data.inputs) {
      const bytes =
        input.data instanceof Uint8Array
          ? input.data
          : new Uint8Array(input.data);
      instance.FS.writeFile(input.name, bytes);
      if (instance.FS.stat(input.name).size !== bytes.length) {
        throw new Error("The input file could not be copied completely.");
      }
    }

    const args = [
      "-nostdin",
      "-y",
      "-nostats",
      "-progress",
      "pipe:2",
      "-probesize",
      "100M",
      "-analyzeduration",
      "100M",
    ];
    for (const input of data.inputs) args.push("-i", input.name);
    args.push(...data.args, data.outputName);

    const code = instance.callMain(args);
    if (code !== 0) {
      throw new Error(`FFmpeg stopped with code ${code}${tailMessage()}`);
    }

    const output = instance.FS.readFile(data.outputName);
    const buffer = output.buffer.slice(
      output.byteOffset,
      output.byteOffset + output.byteLength,
    );
    instance = null;

    post({ type: "done", id: data.id, bytes: buffer }, [buffer]);
  } catch (error) {
    const message =
      (error && error.message ? error.message : String(error)) + tailMessage();
    post({ type: "error", id: data.id, message });
  } finally {
    currentId = null;
  }
}

self.onmessage = (event) => {
  const data = event.data;
  if (!data || data.type !== "job") return;
  queue = queue
    .then(() => run(data))
    .catch((error) => {
      post({
        type: "error",
        id: data.id,
        message: error && error.message ? error.message : String(error),
      });
    });
};
