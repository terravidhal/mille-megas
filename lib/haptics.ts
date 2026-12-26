type VibrateLike = (pattern: number | number[]) => boolean;

interface NavigatorWithVibration {
  vibrate?: VibrateLike;
}

export type HapticKind = "success" | "error" | "tap";

const PATTERNS: Record<HapticKind, number | number[]> = {
  success: 28,
  error: [18, 40, 18],
  tap: 12,
};

export function supportsHaptics(
  nav: NavigatorWithVibration | null | undefined = typeof navigator ===
  "undefined"
    ? undefined
    : (navigator as NavigatorWithVibration),
): boolean {
  return typeof nav?.vibrate === "function";
}

// Fires a short vibration only when the visitor asked for it and the device
// exposes the Vibration API. Every call is best effort: an unsupported device
// or a rejected call must never break the request flow.
export function pulse(
  kind: HapticKind,
  enabled: boolean,
  nav: NavigatorWithVibration | null | undefined = typeof navigator ===
  "undefined"
    ? undefined
    : (navigator as NavigatorWithVibration),
): boolean {
  if (!enabled || typeof nav?.vibrate !== "function") return false;
  try {
    return nav.vibrate(PATTERNS[kind]);
  } catch {
    return false;
  }
}
