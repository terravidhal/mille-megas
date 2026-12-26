import { describe, expect, it } from "vitest";

function luminance(hex: string): number {
  const value = Number.parseInt(hex.slice(1), 16);
  const channels = [(value >> 16) & 255, (value >> 8) & 255, value & 255];
  const linear = channels.map((channel) => {
    const ratio = channel / 255;
    return ratio <= 0.03928
      ? ratio / 12.92
      : Math.pow((ratio + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2];
}

function contrast(foreground: string, background: string): number {
  const first = luminance(foreground);
  const second = luminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

const light = {
  background: "#ffffff",
  card: "#f6f6f7",
  foreground: "#17171a",
  mutedForeground: "#5f5f69",
  primary: "#6d28d9",
  primaryForeground: "#ffffff",
  destructive: "#c62828",
  success: "#1e7a3c",
  warning: "#8a5a00",
};

const dark = {
  background: "#0a0a0b",
  card: "#141416",
  foreground: "#f5f5f6",
  mutedForeground: "#9c9ca6",
  primary: "#8b5cf6",
  destructive: "#f87171",
  success: "#4ade80",
  warning: "#fbbf24",
};

describe("theme contrast", () => {
  it("keeps every light text pair above WCAG AA 4.5:1", () => {
    const pairs: [string, string, string][] = [
      ["foreground on background", light.foreground, light.background],
      ["foreground on card", light.foreground, light.card],
      ["muted on background", light.mutedForeground, light.background],
      ["muted on card", light.mutedForeground, light.card],
      ["primary on background", light.primary, light.background],
      ["primary on card", light.primary, light.card],
      ["white on primary", light.primaryForeground, light.primary],
      ["destructive on background", light.destructive, light.background],
      ["success on background", light.success, light.background],
      ["warning on background", light.warning, light.background],
    ];

    for (const [label, foreground, background] of pairs) {
      expect(contrast(foreground, background), label).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  it("keeps the violet symbol readable on both flat backgrounds", () => {
    expect(contrast("#8b5cf6", "#ffffff")).toBeGreaterThanOrEqual(3);
    expect(contrast("#8b5cf6", "#0a0a0b")).toBeGreaterThanOrEqual(3);
  });

  it("keeps every dark text pair above WCAG AA 4.5:1", () => {
    const pairs: [string, string, string][] = [
      ["foreground on background", dark.foreground, dark.background],
      ["foreground on card", dark.foreground, dark.card],
      ["muted on background", dark.mutedForeground, dark.background],
      ["muted on card", dark.mutedForeground, dark.card],
      ["primary on background", dark.primary, dark.background],
      ["destructive on background", dark.destructive, dark.background],
      ["success on background", dark.success, dark.background],
      ["warning on background", dark.warning, dark.background],
    ];

    for (const [label, foreground, background] of pairs) {
      expect(contrast(foreground, background), label).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });
});
