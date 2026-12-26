"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import type { Locale } from "@/lib/locales";
import {
  createSettingsStore,
  type SettingsStore,
} from "@/lib/settings-store";
import type { Settings, SettingsUpdate } from "@/lib/settings";
import { applyTheme } from "@/lib/theme";

type SettingsContextValue = {
  settings: Settings;
  update: (patch: SettingsUpdate) => void;
  replace: (value: unknown) => Settings;
  reset: () => void;
  clear: () => void;
};

const SettingsContext = createContext<SettingsContextValue | null>(null);

const useIsomorphicLayoutEffect =
  typeof window !== "undefined" ? useLayoutEffect : useEffect;

export function SettingsProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const store: SettingsStore = useMemo(
    () => createSettingsStore(locale),
    [locale],
  );
  const settings = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const update = useMemo(
    () => (patch: SettingsUpdate) => {
      store.update(patch);
    },
    [store],
  );
  const replace = useMemo(
    () => (value: unknown) => store.replace(value),
    [store],
  );
  const reset = useMemo(() => () => store.reset(), [store]);
  const clear = useMemo(() => () => store.clear(), [store]);

  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    applyTheme(settings.theme, media.matches, root);

    if (settings.theme !== "auto") return;

    const onChange = (event: MediaQueryListEvent) => {
      applyTheme("auto", event.matches, root);
    };

    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [settings.theme]);

  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;
    root.dataset.reduceMotion = settings.accessibility.reduceMotion
      ? "true"
      : "false";
    root.dataset.reduceTransparency = settings.accessibility.reduceTransparency
      ? "true"
      : "false";
  }, [
    settings.accessibility.reduceMotion,
    settings.accessibility.reduceTransparency,
  ]);

  const value = useMemo(
    () => ({ settings, update, replace, reset, clear }),
    [settings, update, replace, reset, clear],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error("useSettings must be used inside <SettingsProvider>.");
  }
  return context;
}
