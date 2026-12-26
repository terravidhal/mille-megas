"use client";

import { AnimatePresence, motion } from "motion/react";

import {
  AlertIcon,
  AnimatedIcon,
  CheckIcon,
  DownloadIcon,
  Spinner,
  CloseIcon,
} from "./icons";
import type { IconComponent } from "./icons";
import { BrandMark } from "./wordmark";
import { Progress } from "./prequel/progress";
import { heightSpring, useReduceMotion } from "./prequel/motion";
import { useQueue, type QueueItem, type QueueStatus } from "./queue-provider";
import type { Messages } from "@/lib/messages";

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const statusIcon: Record<Exclude<QueueStatus, "loading">, IconComponent> = {
  success: CheckIcon,
  error: AlertIcon,
  notice: AlertIcon,
  cancelled: CloseIcon,
};

const statusClass: Record<QueueStatus, string> = {
  loading: "text-muted-foreground",
  success: "text-success",
  error: "text-destructive",
  notice: "text-warning",
  cancelled: "text-muted-foreground",
};

function QueueRow({
  item,
  messages,
  onRemove,
  onCancel,
}: {
  item: QueueItem;
  messages: Messages;
  onRemove: (id: string) => void;
  onCancel: (id: string) => void;
}) {
  const Icon = item.status === "loading" ? null : statusIcon[item.status];
  const statusLabel = messages.queue[item.status];
  const stageLabel = item.stage
    ? {
        download: messages.queue.stageDownload,
        engine: messages.queue.stageEngine,
        process: messages.queue.stageProcess,
      }[item.stage]
    : null;
  const running = item.status === "loading";
  const reduce = useReduceMotion();

  return (
    <motion.li
      layout
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={reduce ? { opacity: 0 } : { opacity: 0, height: 0 }}
      transition={reduce ? { duration: 0.15 } : heightSpring}
      className="flex items-start gap-3 border-b border-border py-3 last:border-b-0"
    >
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-md border border-border">
        {Icon ? (
          <AnimatedIcon
            animate={item.status === "success"}
            animateOnHover
            animateOnTap
            animation="tap"
          >
            <Icon className={`size-3.5 ${statusClass[item.status]}`} />
          </AnimatedIcon>
        ) : (
          <Spinner className={`size-3.5 ${statusClass[item.status]}`} />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-sans font-bold text-base text-foreground">
          {item.filename ?? hostOf(item.url)}
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-sans font-semibold text-sm text-muted-foreground">
          <span>{messages.form.modes[item.mode].label}</span>
          <span aria-hidden="true">·</span>
          <span>{statusLabel}</span>
          {stageLabel ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{stageLabel}</span>
            </>
          ) : null}
        </p>
        {running && typeof item.progress === "number" ? (
          <Progress
            value={Math.round(item.progress * 100)}
            className="mt-2 h-1.5"
            aria-label={stageLabel ?? messages.queue.loading}
          />
        ) : null}
        {item.message ? (
          <p className="mt-1 line-clamp-2 text-base leading-5 text-muted-foreground">
            {item.message}
          </p>
        ) : null}
      </div>
      <button
        type="button"
        onClick={() => (running ? onCancel(item.id) : onRemove(item.id))}
        aria-label={running ? messages.queue.cancel : messages.queue.remove}
        title={running ? messages.queue.cancel : messages.queue.remove}
        className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <AnimatedIcon animateOnHover animateOnTap animation="hover">
          <CloseIcon className="size-3" />
        </AnimatedIcon>
      </button>
    </motion.li>
  );
}

export function QueuePanel({ messages }: { messages: Messages }) {
  const { items, remove, cancel, clearFinished } = useQueue();
  const hasFinished = items.some((item) => item.status !== "loading");

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-3">
        <h2 className="font-sans font-extrabold text-base text-foreground">
          {messages.queue.title}{" "}
          <span className="ml-1 rounded border border-border px-1 py-0.5 text-sm text-muted-foreground">
            {messages.queue.beta}
          </span>
        </h2>
        {hasFinished ? (
          <button
            type="button"
            onClick={clearFinished}
            className="font-sans font-bold text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            {messages.queue.clear}
          </button>
        ) : null}
      </div>

      {items.length === 0 ? (
        <div className="flex flex-col items-center gap-4 px-6 py-10 text-center">
          <span className="flex size-14 items-center justify-center rounded-xl border border-dashed border-border">
            <BrandMark className="h-7" />
          </span>
          <div>
            <p className="font-sans font-bold text-base text-foreground">
              {messages.queue.emptyTitle}
            </p>
            <p className="mt-1 font-sans font-semibold text-base leading-6 text-muted-foreground">
              {messages.queue.emptyMessage}
            </p>
          </div>
        </div>
      ) : (
        <ul className="max-h-[min(60vh,420px)] overflow-y-auto px-4">
          <AnimatePresence initial={false}>
            {items.map((item) => (
              <QueueRow
                key={item.id}
                item={item}
                messages={messages}
                onRemove={remove}
                onCancel={cancel}
              />
            ))}
          </AnimatePresence>
        </ul>
      )}

      <div className="flex items-center gap-2 border-t border-border px-4 py-2.5 font-sans font-semibold text-sm text-muted-foreground">
        <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
          <DownloadIcon className="size-3" />
        </AnimatedIcon>
        {items.length === 0
          ? messages.queue.emptyTitle
          : `${items.length} · ${messages.queue.title}`}
      </div>
    </div>
  );
}
