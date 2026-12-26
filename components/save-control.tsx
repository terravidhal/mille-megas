"use client";

import type { ReactNode } from "react";

import type { SaveAction, SaveTarget } from "@/lib/save";
import { AnimatedIcon, CopyIcon, DownloadIcon, ShareIcon } from "./icons";

// Kept as a component instead of a dynamic component variable so React sees a
// stable type and the icon keeps its identity between renders.
export function SaveActionIcon({
  action,
  className,
}: {
  action: SaveAction;
  className?: string;
}) {
  const Icon =
    action === "share" ? ShareIcon : action === "copy" ? CopyIcon : DownloadIcon;
  return (
    <AnimatedIcon animateOnHover animateOnTap animation="hover">
      <Icon className={className} />
    </AnimatedIcon>
  );
}

// Renders a real link for the download method so the browser keeps its native
// download behaviour (and keyboard/middle-click work). Every other method
// becomes a button that asks the page to run the save flow.
export function SaveControl({
  action,
  target,
  label,
  className,
  shortcut,
  children,
  onActivate,
}: {
  action: SaveAction;
  target: SaveTarget;
  label: string;
  className?: string;
  shortcut?: string;
  children: ReactNode;
  onActivate: (target: SaveTarget) => void;
}) {
  if (action === "download") {
    return (
      <a
        href={target.url}
        download={target.filename}
        rel="noreferrer"
        aria-label={label}
        aria-keyshortcuts={shortcut}
        className={className}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onActivate(target)}
      aria-label={label}
      aria-keyshortcuts={shortcut}
      className={className}
    >
      {children}
    </button>
  );
}
