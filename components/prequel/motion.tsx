"use client";

import * as React from "react";
import { MotionConfig, type Transition } from "motion/react";

import { useSettings } from "@/components/settings-provider";
import { useHydratedReducedMotion } from "@/lib/use-reduced-motion";
import { cn } from "@/lib/utils";

const TempoContext = React.createContext(1);

export function PrequelMotionProvider({
  tempo = 1,
  children,
}: {
  tempo?: number;
  children: React.ReactNode;
}) {
  const value = React.useMemo(() => Math.max(0.4, tempo), [tempo]);
  const { settings } = useSettings();
  const reducedMotion = settings.accessibility.reduceMotion ? "always" : "user";
  return (
    <TempoContext.Provider value={value}>
      <MotionConfig reducedMotion={reducedMotion}>{children}</MotionConfig>
    </TempoContext.Provider>
  );
}

export function useTempo() {
  return React.useContext(TempoContext);
}

const TIME_KEYS = [
  "duration",
  "visualDuration",
  "delay",
  "repeatDelay",
  "delayChildren",
] as const;

function scaleValue(transition: Transition, tempo: number): Transition {
  if (tempo === 1 || !transition || typeof transition !== "object") {
    return transition;
  }
  const next: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(transition)) {
    if (
      typeof value === "number" &&
      (TIME_KEYS as readonly string[]).includes(key)
    ) {
      next[key] = value * tempo;
    } else if (typeof value === "number" && key === "stiffness") {
      next[key] = value / (tempo * tempo);
    } else if (typeof value === "number" && key === "damping") {
      next[key] = value / tempo;
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      next[key] = scaleValue(value as Transition, tempo);
    } else {
      next[key] = value;
    }
  }
  return next as Transition;
}

export function useTempoTransition(transition: Transition) {
  const tempo = useTempo();
  return React.useMemo(
    () => scaleValue(transition, tempo),
    [tempo, transition],
  );
}

export function useReduceMotion() {
  const system = useHydratedReducedMotion();
  const { settings } = useSettings();
  return system || settings.accessibility.reduceMotion;
}

export function useMounted() {
  return React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

type SlotProps = React.HTMLAttributes<HTMLElement> & {
  children?: React.ReactNode;
  ref?: React.Ref<HTMLElement>;
};

export function Slot({ children, ...props }: SlotProps) {
  if (!React.isValidElement<Record<string, unknown>>(children)) {
    return null;
  }
  const child = children as React.ReactElement<Record<string, unknown>>;
  const childProps = child.props;
  return React.cloneElement(child, {
    ...props,
    ...childProps,
    className: cn(
      String(props.className ?? ""),
      String(childProps.className ?? ""),
    ),
    style: {
      ...((props.style as React.CSSProperties) ?? {}),
      ...((childProps.style as React.CSSProperties) ?? {}),
    },
  } as Record<string, unknown>);
}

export const easeSoft = [0.215, 0.61, 0.355, 1] as const;
export const easeEnter = [0.25, 0.1, 0.35, 1] as const;
export const easeLeave = [0, 0, 0.58, 1] as const;
export const easeAway = [0.33, 0.17, 0.67, 0.5] as const;

export const pressSpring: Transition = {
  type: "spring",
  stiffness: 550,
  damping: 30,
  restSpeed: 10,
};

export const selectionSpring: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
};

export const tooltipSpring: Transition = {
  type: "spring",
  stiffness: 400,
  damping: 31,
};

export const dialogSpring: Transition = {
  type: "spring",
  stiffness: 150,
  damping: 25,
};

export const toastSpring: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 24,
};

export const heightSpring: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 30,
  bounce: 0,
  restDelta: 0.01,
};

export const progressSpring: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 35,
  restDelta: 0.01,
  restSpeed: 0.1,
};

export const thumbSpring: Transition = {
  type: "spring",
  stiffness: 300,
  damping: 25,
};

export const menuTween: Transition = {
  duration: 0.16,
  ease: easeSoft,
};

export const overlayTween: Transition = {
  duration: 0.4,
  ease: easeSoft,
};

export const panelOutTween: Transition = {
  duration: 0.15,
  ease: easeLeave,
};

export const panelInTween: Transition = {
  duration: 0.3,
  ease: easeEnter,
};

export const exitTween: Transition = {
  duration: 0.2,
  ease: easeAway,
};

export function flipTransform(side: "top" | "bottom" | "left" | "right") {
  const rotate =
    side === "top"
      ? "rotateX(-20deg)"
      : side === "bottom"
        ? "rotateX(20deg)"
        : side === "left"
          ? "rotateY(20deg)"
          : "rotateY(-20deg)";
  return `perspective(500px) ${rotate} scale(0.8)`;
}

export function uprightTransform(side: "top" | "bottom" | "left" | "right") {
  const rotate =
    side === "left" || side === "right" ? "rotateY(0deg)" : "rotateX(0deg)";
  return `perspective(500px) ${rotate} scale(1)`;
}
