"use client";

import { useEffect, useRef, useState } from "react";

import type { ApiResponse } from "@/lib/api";
import type { BatchLink } from "@/lib/batch";
import { resolveApiError, serviceClosedError } from "@/lib/errors";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/messages";
import { pickerItemFilename } from "@/lib/result";
import { downloadInFrame } from "@/lib/save";
import { formatSize } from "@/lib/size";
import { AlertIcon, ArrowDownIcon, CheckIcon, DownloadIcon } from "./icons";

const PARALLEL = 2;
// The API forgets a file after 90 seconds: ask again shortly before that.
const FRESH_MS = 75_000;
const BETWEEN_DOWNLOADS_MS = 1_200;
const MAX_RATE_WAIT_SECONDS = 60;

interface BatchFile {
  url: string;
  name: string;
  size?: number;
}

interface Row {
  link: BatchLink;
  state: "waiting" | "loading" | "ready" | "error";
  files: BatchFile[];
  message?: string;
  readyAt: number;
}

export type BatchRequest = (
  url: string,
  service: string,
) => Promise<ApiResponse>;

const pause = (ms: number) =>
  new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function filesOf(response: ApiResponse): BatchFile[] {
  if (response.status === "tunnel" || response.status === "redirect") {
    return [
      { url: response.url, name: response.filename, size: response.size },
    ];
  }
  if (response.status === "picker") {
    return (response.picker ?? []).map((item, index) => ({
      url: item.url,
      name: pickerItemFilename(item, index),
    }));
  }
  return [];
}

export function BatchPanel({
  links,
  dropped,
  request,
  locale,
  messages,
  onDone,
}: {
  links: BatchLink[];
  dropped: number;
  request: BatchRequest;
  locale: string;
  messages: Messages;
  onDone: () => void;
}) {
  const text = messages.batch;
  const [rows, setRows] = useState<Row[]>(() =>
    links.map((link) => {
      const base = { link, files: [], readyAt: 0 };
      if (link.kind === "allowed") return { ...base, state: "waiting" };
      return {
        ...base,
        state: "error",
        message:
          link.kind === "closed"
            ? serviceClosedError(messages, link.service).title
            : text.unsupported,
      };
    }),
  );
  const rowsRef = useRef(rows);
  const requestRef = useRef(request);
  const alive = useRef(true);
  const [running, setRunning] = useState<{ index: number; total: number } | null>(
    null,
  );

  useEffect(() => {
    requestRef.current = request;
  });

  function patch(index: number, change: Partial<Row>) {
    rowsRef.current = rowsRef.current.map((row, position) =>
      position === index ? { ...row, ...change } : row,
    );
    if (alive.current) setRows(rowsRef.current);
  }

  async function load(index: number, retry = true): Promise<void> {
    const { link } = rowsRef.current[index];
    if (link.kind !== "allowed") return;
    patch(index, { state: "loading", message: undefined });

    let response: ApiResponse;
    try {
      response = await requestRef.current(link.url, link.service);
    } catch {
      patch(index, { state: "error", message: text.failed });
      return;
    }
    if (!alive.current) return;

    if (response.status === "error") {
      const details = response.error;
      if (retry && details?.code?.endsWith("rate_exceeded")) {
        patch(index, { state: "waiting" });
        const seconds = Math.min(
          details.context?.limit ?? MAX_RATE_WAIT_SECONDS,
          MAX_RATE_WAIT_SECONDS,
        );
        await pause(seconds * 1000);
        if (alive.current) await load(index, false);
        return;
      }
      patch(index, {
        state: "error",
        message: resolveApiError(messages, details, link.service).title,
      });
      return;
    }

    const files = filesOf(response);
    patch(
      index,
      files.length > 0
        ? { state: "ready", files, readyAt: Date.now() }
        : { state: "error", message: text.failed },
    );
  }

  useEffect(() => {
    alive.current = true;
    const waiting = rowsRef.current
      .map((row, index) => (row.state === "waiting" ? index : -1))
      .filter((index) => index >= 0);

    // Started on the next tick, so that React's double mount in development
    // does not send every link twice.
    const timer = window.setTimeout(() => {
      for (let worker = 0; worker < PARALLEL; worker += 1) {
        void (async () => {
          while (alive.current) {
            const index = waiting.shift();
            if (index === undefined) return;
            await load(index);
          }
        })();
      }
    }, 0);

    return () => {
      alive.current = false;
      window.clearTimeout(timer);
    };
    // The list is fixed for the life of the panel: a new list mounts a new one.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function save(index: number) {
    if (Date.now() - rowsRef.current[index].readyAt > FRESH_MS) {
      await load(index);
    }
    const row = rowsRef.current[index];
    if (row.state !== "ready") return;
    for (const [position, file] of row.files.entries()) {
      if (!alive.current) return;
      if (position > 0) await pause(BETWEEN_DOWNLOADS_MS);
      downloadInFrame(file.url);
    }
  }

  async function saveAll() {
    const ready = rowsRef.current
      .map((row, index) => (row.state === "ready" ? index : -1))
      .filter((index) => index >= 0);
    for (const [position, index] of ready.entries()) {
      if (!alive.current) return;
      setRunning({ index: position + 1, total: ready.length });
      await save(index);
      await pause(BETWEEN_DOWNLOADS_MS);
    }
    if (alive.current) setRunning(null);
  }

  const done = rows.filter(
    (row) => row.state === "ready" || row.state === "error",
  ).length;
  const readyCount = rows.filter((row) => row.state === "ready").length;

  return (
    <section aria-labelledby="batch-title" className="w-full">
      <h2
        id="batch-title"
        className="font-sans font-semibold text-base text-foreground"
      >
        {text.title}
      </h2>
      <p
        role="status"
        className="mt-1 font-sans font-semibold text-base text-muted-foreground"
      >
        {fillTemplate(text.progress, { done, total: rows.length })}
      </p>
      {dropped > 0 ? (
        <p className="mt-1 font-sans font-semibold text-sm text-muted-foreground">
          {text.dropped}
        </p>
      ) : null}

      <ul className="mt-4 max-h-[24rem] overflow-y-auto rounded-md border border-border bg-background">
        {rows.map((row, index) => {
          const total = row.files.reduce(
            (sum, file) => sum + (file.size ?? 0),
            0,
          );
          const name =
            row.files.length === 1
              ? row.files[0].name
              : new URL(row.link.url).hostname.replace(/^www\./, "");
          const detail =
            row.state === "waiting"
              ? text.waiting
              : row.state === "loading"
                ? text.loading
                : row.state === "error"
                  ? row.message
                  : row.files.length > 1
                    ? fillTemplate(text.files, { count: row.files.length })
                    : total > 0
                      ? formatSize(total, locale)
                      : "";
          const Icon =
            row.state === "error"
              ? AlertIcon
              : row.state === "ready"
                ? CheckIcon
                : ArrowDownIcon;
          return (
            <li
              key={row.link.url}
              data-state={row.state}
              className="flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0"
            >
              <Icon
                className={
                  row.state === "ready"
                    ? "size-4 shrink-0 text-success"
                    : "size-4 shrink-0 text-muted-foreground"
                }
              />
              <div className="min-w-0 flex-1">
                <p
                  title={row.link.url}
                  className="truncate font-sans font-semibold text-base text-foreground"
                >
                  {name}
                </p>
                {detail ? (
                  <p className="font-sans font-semibold text-sm text-muted-foreground">
                    {detail}
                  </p>
                ) : null}
              </div>
              {row.state === "ready" ? (
                <button
                  type="button"
                  onClick={() => void save(index)}
                  aria-label={fillTemplate(text.download, { name })}
                  className="flex size-11 shrink-0 items-center justify-center rounded-lg text-primary transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
                >
                  <DownloadIcon className="size-4" />
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>

      {readyCount > 1 ? (
        <>
          <button
            type="button"
            onClick={() => void saveAll()}
            disabled={running !== null || done < rows.length}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 font-sans font-bold text-base text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-80"
          >
            <DownloadIcon className="size-4" />
            {running ? fillTemplate(text.allRunning, running) : text.all}
          </button>
          <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
            {text.allHint}
          </p>
        </>
      ) : null}

      <button
        type="button"
        onClick={onDone}
        className="mt-4 inline-flex min-h-6 items-center py-1 font-sans font-semibold text-sm text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-foreground hover:decoration-foreground"
      >
        {messages.states.newLink}
      </button>
    </section>
  );
}
