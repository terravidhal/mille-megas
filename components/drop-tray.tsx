"use client";

import { useEffect, useRef, type ReactNode } from "react";

import type { Messages } from "@/lib/messages";
import {
  AnimatedIcon,
  ArrowDownIcon,
  CheckIcon,
} from "./icons";
import { useQueue } from "./queue-provider";
import { BrandMark } from "./wordmark";

/**
 * The tray: the link goes down on the left, the file lands here. It is empty
 * at first, then holds the current result and the names of the earlier ones.
 */
export function DropTray({
  messages,
  empty,
  settled,
  children,
}: {
  messages: Messages;
  empty: boolean;
  /** A result or an error just landed: bring it into view on small screens. */
  settled: boolean;
  children: ReactNode;
}) {
  const { items } = useQueue();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (settled) ref.current?.scrollIntoView?.({ block: "nearest" });
  }, [settled]);

  const earlier = items
    .slice(1)
    .filter((item) => item.status === "success" && item.filename)
    .slice(0, 4);

  return (
    <div
      ref={ref}
      data-testid="drop-tray"
      className="flex w-full min-w-0 scroll-mb-24 flex-col self-center lg:row-span-2 rounded-2xl border border-border bg-card lg:min-h-[29rem]"
    >
      <div className="flex flex-1 flex-col justify-center p-5 sm:p-7">
        {empty ? (
          <div className="flex flex-col items-center gap-4 text-center lg:gap-6">
            <BrandMark className="hidden lg:block lg:h-28" />
            <span className="flex w-40 justify-center border-b-[3px] border-primary pb-2">
              <AnimatedIcon
                animateOnView
                animateOnViewOnce={false}
                loop
                loopDelay={900}
                animation="loop"
                className="inline-flex text-primary"
              >
                <ArrowDownIcon className="size-7" />
              </AnimatedIcon>
            </span>
            <p className="max-w-[16ch] text-balance font-display font-extrabold text-xl leading-tight tracking-tight text-foreground lg:text-2xl">
              {messages.home.tagline}
            </p>
          </div>
        ) : (
          children
        )}
      </div>
      {earlier.length > 0 ? (
        <ul className="border-t border-border px-5 py-3 sm:px-7">
          {earlier.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-2.5 py-1.5 font-sans font-semibold text-sm text-muted-foreground"
            >
              <CheckIcon className="size-4 shrink-0 text-success" />
              <span className="truncate">{item.filename}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
