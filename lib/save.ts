export const SAVE_METHODS = ["ask", "download", "share", "copy"] as const;
export type SaveMethod = (typeof SAVE_METHODS)[number];

export type SaveAction = "download" | "share" | "copy" | "ask";

export type SaveOutcome =
  | "downloaded"
  | "shared"
  | "copied"
  | "cancelled"
  | "ask"
  | "error";

export interface SaveTarget {
  url: string;
  filename: string;
}

export interface SaveCapabilities {
  share: boolean;
  copy: boolean;
  isIOS: boolean;
  isStandalone: boolean;
}

export interface SaveHandlers {
  download: (target: SaveTarget) => void;
  share: ((target: SaveTarget) => Promise<void>) | null;
  copy: ((text: string) => Promise<void>) | null;
}

interface NavigatorLike {
  share?: unknown;
  clipboard?: { writeText?: unknown };
  userAgent?: string;
  platform?: string;
  maxTouchPoints?: number;
  standalone?: boolean;
}

interface WindowLike {
  matchMedia?: (query: string) => { matches: boolean };
}

function isFunction(value: unknown): value is (...args: never[]) => unknown {
  return typeof value === "function";
}

export function detectIOS(
  nav: NavigatorLike | null | undefined,
): boolean {
  if (!nav) return false;
  const userAgent = nav.userAgent ?? "";
  if (/iPad|iPhone|iPod/.test(userAgent)) return true;
  // iPadOS 13+ reports a desktop macOS user agent, so touch points decide.
  return nav.platform === "MacIntel" && (nav.maxTouchPoints ?? 0) > 1;
}

export function detectStandalone(win: WindowLike | null | undefined): boolean {
  if (!win?.matchMedia) return false;
  try {
    return win.matchMedia("(display-mode: standalone)").matches;
  } catch {
    return false;
  }
}

export function detectSaveCapabilities(
  nav: NavigatorLike | null | undefined,
  win: WindowLike | null | undefined,
): SaveCapabilities {
  const standalone =
    nav?.standalone === true || detectStandalone(win);

  return {
    share: isFunction(nav?.share),
    copy: isFunction(nav?.clipboard?.writeText),
    isIOS: detectIOS(nav),
    isStandalone: standalone,
  };
}

// Picks what the preferred method turns into on this device. When the browser
// cannot do the requested action, the answer is "ask" so the UI can offer the
// methods that do work instead of failing silently.
export function resolveSaveAction(
  method: SaveMethod,
  capabilities: SaveCapabilities,
): SaveAction {
  switch (method) {
    case "download":
      return "download";
    case "share":
      return capabilities.share ? "share" : "ask";
    case "copy":
      return capabilities.copy ? "copy" : "ask";
    default:
      return "ask";
  }
}

export async function performSave(
  target: SaveTarget,
  action: SaveAction,
  handlers: SaveHandlers,
): Promise<SaveOutcome> {
  try {
    if (action === "download") {
      handlers.download(target);
      return "downloaded";
    }

    if (action === "share") {
      if (!handlers.share) return "ask";
      await handlers.share(target);
      return "shared";
    }

    if (action === "copy") {
      if (!handlers.copy) return "ask";
      await handlers.copy(target.url);
      return "copied";
    }

    return "ask";
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return "cancelled";
    }
    return "error";
  }
}

export function triggerBrowserDownload(target: SaveTarget): void {
  if (typeof document === "undefined") return;

  const link = document.createElement("a");
  link.href = target.url;
  link.download = target.filename;
  link.rel = "noreferrer";
  document.body.append(link);
  link.click();
  link.remove();
}

// Several files in a row: a frame per file, so that one slow answer does not
// cancel the previous one, as successive link clicks would.
export function downloadInFrame(url: string): void {
  if (typeof document === "undefined") return;

  const frame = document.createElement("iframe");
  frame.hidden = true;
  frame.src = url;
  document.body.append(frame);
  window.setTimeout(() => frame.remove(), 180_000);
}

export function browserCapabilities(): SaveCapabilities {
  const nav =
    typeof navigator === "undefined"
      ? undefined
      : (navigator as unknown as NavigatorLike);
  const win = typeof window === "undefined" ? undefined : window;
  return detectSaveCapabilities(nav, win);
}

export function browserSaveHandlers(): SaveHandlers {
  const nav = typeof navigator === "undefined" ? undefined : navigator;
  const share =
    typeof nav?.share === "function"
      ? async (target: SaveTarget) => {
          await nav.share({
            title: target.filename,
            url: target.url,
          });
        }
      : null;

  const copy =
    typeof nav?.clipboard?.writeText === "function"
      ? (text: string) => nav.clipboard.writeText(text)
      : null;

  return {
    download: triggerBrowserDownload,
    share,
    copy,
  };
}
