import { AuthError } from "./auth";
import { currentResolvedTheme, type ThemeMode } from "./theme";

export const TURNSTILE_SCRIPT_URL =
  "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

const TURNSTILE_SCRIPT_ID = "cf-turnstile-script";
const DEFAULT_CHALLENGE_TIMEOUT_MS = 15_000;

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: "light" | "dark" | "auto";
  language?: string;
  size?: "normal" | "compact" | "flexible";
  appearance?: "always" | "execute" | "interaction-only";
  callback: (token: string) => void;
  "error-callback"?: () => void;
  "expired-callback"?: () => void;
  "timeout-callback"?: () => void;
}

export interface TurnstileApi {
  render(container: HTMLElement, options: TurnstileRenderOptions): string;
  remove(widgetId: string): void;
  reset(widgetId?: string): void;
  execute(widgetId?: string): void;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let scriptPromise: Promise<TurnstileApi> | null = null;

export function loadTurnstileScript(): Promise<TurnstileApi> {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return Promise.reject(new AuthError("turnstile_unavailable"));
  }

  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const script = document.createElement("script");

    function fail() {
      script.remove();
      scriptPromise = null;
      reject(new AuthError("turnstile_unavailable"));
    }

    script.id = TURNSTILE_SCRIPT_ID;
    script.src = TURNSTILE_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.addEventListener(
      "load",
      () => {
        if (window.turnstile) resolve(window.turnstile);
        else fail();
      },
      { once: true },
    );
    script.addEventListener("error", fail, { once: true });

    document.head.appendChild(script);
  });

  return scriptPromise;
}

export interface RequestTurnstileOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  language?: string;
  theme?: ThemeMode;
}

export async function requestTurnstileToken(
  container: HTMLElement,
  sitekey: string,
  options: RequestTurnstileOptions = {},
): Promise<string> {
  const api = await loadTurnstileScript();

  if (options.signal?.aborted) {
    throw new AuthError("turnstile_invalid");
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_CHALLENGE_TIMEOUT_MS;
  const theme =
    options.theme === "auto" || options.theme === undefined
      ? currentResolvedTheme()
      : options.theme;

  return new Promise<string>((resolve, reject) => {
    const host = document.createElement("div");
    container.replaceChildren(host);

    let widgetId: string | undefined;
    let settled = false;

    function cleanup() {
      if (timer) clearTimeout(timer);
      options.signal?.removeEventListener("abort", onAbort);
      if (widgetId) {
        try {
          api.remove(widgetId);
        } catch {
          // The widget is best-effort: it may already be gone.
        }
      }
      host.remove();
    }

    function settle(error: AuthError | null, token?: string) {
      if (settled) return;
      settled = true;
      if (error) reject(error);
      else resolve(token as string);
      // Removing a widget from inside its own callback can confuse Turnstile,
      // so defer the cleanup to the next tick.
      setTimeout(cleanup, 0);
    }

    function onAbort() {
      settle(new AuthError("turnstile_invalid"));
    }

    if (options.signal) {
      options.signal.addEventListener("abort", onAbort, { once: true });
    }

    const timer = setTimeout(() => settle(new AuthError("timeout")), timeoutMs);

    try {
      widgetId = api.render(host, {
        sitekey,
        theme,
        size: "flexible",
        appearance: "interaction-only",
        language: options.language,
        callback: (token) => settle(null, token),
        "error-callback": () => settle(new AuthError("turnstile_invalid")),
        "expired-callback": () => {},
        "timeout-callback": () => settle(new AuthError("timeout")),
      });
    } catch {
      settle(new AuthError("turnstile_unavailable"));
    }
  });
}
