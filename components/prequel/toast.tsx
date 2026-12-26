"use client";

import * as React from "react";
import { AnimatePresence, motion } from "motion/react";

import { cn } from "@/lib/utils";
import {
  AlertIcon,
  AnimatedIcon,
  CheckIcon,
  CloseIcon,
  InfoIcon,
  type IconComponent,
} from "../icons";
import { toastSpring, useReduceMotion } from "./motion";

export type ToastTone = "default" | "success" | "destructive";

export type ToastInput = {
  title: string;
  description?: string;
  tone?: ToastTone;
  duration?: number;
};

type ToastItem = ToastInput & { id: string };

type ToastContextValue = {
  toasts: ToastItem[];
  toast: (input: ToastInput) => string;
  dismiss: (id: string) => void;
};

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const context = React.useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside <ToastProvider>.");
  return context;
}

export function ToastProvider({ children }: { children?: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const timers = React.useRef(new Map<string, number>());

  const dismiss = React.useCallback((id: string) => {
    setToasts((current) => current.filter((item) => item.id !== id));
    const timer = timers.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timers.current.delete(id);
    }
  }, []);

  const toast = React.useCallback(
    (input: ToastInput) => {
      const id =
        globalThis.crypto?.randomUUID?.() ??
        `toast-${Date.now()}-${Math.random().toString(16).slice(2)}`;
      setToasts((current) => [...current.slice(-2), { ...input, id }]);
      const duration = input.duration ?? 4000;
      if (duration > 0) {
        const timer = window.setTimeout(() => dismiss(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [dismiss],
  );

  React.useEffect(() => {
    const pending = timers.current;
    return () => {
      pending.forEach((timer) => window.clearTimeout(timer));
      pending.clear();
    };
  }, []);

  const value = React.useMemo(
    () => ({ toasts, toast, dismiss }),
    [toasts, toast, dismiss],
  );

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}

const toneIcon: Record<ToastTone, IconComponent> = {
  default: InfoIcon,
  success: CheckIcon,
  destructive: AlertIcon,
};

const toneClass: Record<ToastTone, string> = {
  default: "text-primary",
  success: "text-success",
  destructive: "text-destructive",
};

export function Toaster() {
  const { toasts, dismiss } = useToast();
  const reduce = useReduceMotion();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:items-end"
    >
      <AnimatePresence initial={false}>
        {toasts.map((item) => {
          const Icon = toneIcon[item.tone ?? "default"];
          return (
            <motion.div
              key={item.id}
              layout
              role="status"
              initial={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, y: 12, scale: 0.98 }
              }
              animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={
                reduce
                  ? { opacity: 0 }
                  : { opacity: 0, y: 6, scale: 0.985 }
              }
              transition={reduce ? { duration: 0.2 } : toastSpring}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-border bg-popover p-3.5 text-popover-foreground"
            >
              <span
                className={cn(
                  "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-accent",
                  toneClass[item.tone ?? "default"],
                )}
              >
                <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                  <Icon className="size-4" />
                </AnimatedIcon>
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold">{item.title}</p>
                {item.description ? (
                  <p className="mt-0.5 text-base leading-6 text-muted-foreground">
                    {item.description}
                  </p>
                ) : null}
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(item.id)}
                className="flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
              >
                <AnimatedIcon animateOnHover animateOnTap animation="hover">
                  <CloseIcon className="size-4" />
                </AnimatedIcon>
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
