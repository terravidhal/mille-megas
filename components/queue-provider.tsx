"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type QueueStatus =
  | "loading"
  | "success"
  | "error"
  | "notice"
  | "cancelled";
export type QueueMode = "auto" | "audio" | "mute";
export type QueueStage = "download" | "engine" | "process";

export interface QueueItem {
  id: string;
  url: string;
  service: string;
  mode: QueueMode;
  status: QueueStatus;
  filename?: string;
  message?: string;
  progress?: number;
  stage?: QueueStage;
  createdAt: number;
}

export interface QueueInput {
  url: string;
  service: string;
  mode: QueueMode;
}

type QueueContextValue = {
  items: QueueItem[];
  add: (input: QueueInput) => string;
  update: (id: string, patch: Partial<Omit<QueueItem, "id">>) => void;
  remove: (id: string) => void;
  clearFinished: () => void;
  registerCancel: (id: string, cancel: (() => void) | null) => void;
  cancel: (id: string) => void;
  isOpen: boolean;
  setOpen: (open: boolean) => void;
  requestOpen: () => void;
};

const QueueContext = createContext<QueueContextValue | null>(null);

function makeId(): string {
  return (
    globalThis.crypto?.randomUUID?.() ??
    `queue-${Date.now()}-${Math.random().toString(16).slice(2)}`
  );
}

export function QueueProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<QueueItem[]>([]);
  const [isOpen, setOpen] = useState(false);
  const cancelHandlers = useRef(new Map<string, () => void>());

  const add = useCallback((input: QueueInput) => {
    const id = makeId();
    const item: QueueItem = {
      id,
      url: input.url,
      service: input.service,
      mode: input.mode,
      status: "loading",
      createdAt: Date.now(),
    };
    setItems((current) => [item, ...current].slice(0, 12));
    return id;
  }, []);

  const update = useCallback(
    (id: string, patch: Partial<Omit<QueueItem, "id">>) => {
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, ...patch } : item)),
      );
    },
    [],
  );

  const registerCancel = useCallback(
    (id: string, cancel: (() => void) | null) => {
      if (cancel) cancelHandlers.current.set(id, cancel);
      else cancelHandlers.current.delete(id);
    },
    [],
  );

  const cancel = useCallback((id: string) => {
    const handler = cancelHandlers.current.get(id);
    if (handler) handler();
  }, []);

  const remove = useCallback((id: string) => {
    const handler = cancelHandlers.current.get(id);
    if (handler) {
      handler();
      cancelHandlers.current.delete(id);
    }
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const clearFinished = useCallback(() => {
    setItems((current) =>
      current.filter((item) => item.status === "loading"),
    );
  }, []);

  const requestOpen = useCallback(() => {
    setOpen(true);
  }, []);

  const value = useMemo(
    () => ({
      items,
      add,
      update,
      remove,
      clearFinished,
      registerCancel,
      cancel,
      isOpen,
      setOpen,
      requestOpen,
    }),
    [
      items,
      add,
      update,
      remove,
      clearFinished,
      registerCancel,
      cancel,
      isOpen,
      requestOpen,
    ],
  );

  return (
    <QueueContext.Provider value={value}>{children}</QueueContext.Provider>
  );
}

export function useQueue(): QueueContextValue {
  const context = useContext(QueueContext);
  if (!context) throw new Error("useQueue must be used inside <QueueProvider>.");
  return context;
}
