export const THEME_MODES = ["auto", "light", "dark"] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

export type ResolvedTheme = "light" | "dark";

export const DEFAULT_THEME: ThemeMode = "dark";

export const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: "#ffffff",
  dark: "#0a0a0b",
};

export function isThemeMode(value: unknown): value is ThemeMode {
  return (
    value === "auto" || value === "light" || value === "dark"
  );
}

export function resolveTheme(
  theme: ThemeMode,
  prefersDark: boolean,
): ResolvedTheme {
  if (theme === "auto") return prefersDark ? "dark" : "light";
  return theme;
}

// Reads the theme the page is currently wearing. The inline script and the
// settings provider both write it to <html data-theme>.
export function currentResolvedTheme(): ResolvedTheme {
  if (typeof document !== "undefined") {
    const value = document.documentElement.dataset.theme;
    if (value === "light" || value === "dark") return value;
  }

  if (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function"
  ) {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light";
  }

  return "light";
}

export function applyTheme(
  theme: ThemeMode,
  prefersDark: boolean,
  root: HTMLElement = document.documentElement,
): ResolvedTheme {
  const resolved = resolveTheme(theme, prefersDark);

  root.dataset.theme = resolved;
  root.classList.toggle("dark", resolved === "dark");
  root.classList.toggle("light", resolved === "light");
  root.style.colorScheme = resolved;

  if (typeof document !== "undefined") {
    const color = THEME_COLORS[resolved];
    document
      .querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')
      .forEach((meta) => {
        meta.content = color;
      });
  }

  return resolved;
}

// Blocking script painted in <head>: it applies the saved theme before React
// hydrates, so a light or dark preference never flashes the wrong colours.
export function themeInitScript(storageKey: string): string {
  return `(function(){try{var raw=localStorage.getItem(${JSON.stringify(
    storageKey,
  )});var theme="dark";if(raw){var parsed=JSON.parse(raw);if(parsed&&(parsed.theme==="light"||parsed.theme==="dark"||parsed.theme==="auto")){theme=parsed.theme;}}var prefersDark=typeof window.matchMedia==="function"&&window.matchMedia("(prefers-color-scheme: dark)").matches;var dark=theme==="dark"||(theme==="auto"&&prefersDark);var root=document.documentElement;root.setAttribute("data-theme",dark?"dark":"light");root.classList.toggle("dark",dark);root.classList.toggle("light",!dark);root.style.colorScheme=dark?"dark":"light";var color=dark?"#0a0a0b":"#ffffff";var metas=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<metas.length;i+=1){metas[i].setAttribute("content",color);}}catch(_){}})();`;
}
