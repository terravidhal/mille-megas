"use client";

import { useEffect, useState } from "react";

import type { Messages } from "@/lib/messages";
import {
  SUPPORTED_SERVICES,
  isClosedService,
  isPublicOnlyService,
  resolveSupportedServices,
  type ServiceSource,
  type SupportedService,
} from "@/lib/services";

const TIMEOUT_MS = 4_000;

export function ServiceList({ messages }: { messages: Messages }) {
  const [services, setServices] = useState<readonly SupportedService[]>(
    SUPPORTED_SERVICES,
  );
  const [source, setSource] = useState<ServiceSource>("static");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await fetch("/api/services", {
          headers: { Accept: "application/json" },
          cache: "no-store",
          credentials: "omit",
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!response.ok) return;

        const data: unknown = await response.json();
        if (!active || typeof data !== "object" || data === null) return;

        const record = data as { services?: unknown; source?: unknown };
        if (record.source !== "api" || !Array.isArray(record.services)) return;

        setServices(
          resolveSupportedServices(
            record.services.filter(
              (value): value is string => typeof value === "string",
            ),
          ),
        );
        setSource("api");
      } catch {
        // Keep the static list when the proxy is unreachable.
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div data-testid="service-list" data-source={source}>
      <ul className="flex flex-wrap gap-2">
        {services.map((service) => {
          const closed = isClosedService(service);
          return (
            <li
              key={service}
              className={
                closed
                  ? "inline-flex items-center gap-2 rounded-md border border-dashed border-border px-2 py-1 font-sans font-semibold text-base text-muted-foreground"
                  : "inline-flex items-center gap-2 rounded-md border border-transparent bg-accent px-2 py-1 font-sans font-semibold text-base text-foreground"
              }
            >
              <span>{messages.services.names[service]}</span>
              {closed ? (
                <span className="text-sm text-muted-foreground">
                  {messages.services.soon}
                </span>
              ) : isPublicOnlyService(service) ? (
                <span className="text-sm text-muted-foreground">
                  {messages.services.publicOnly}
                </span>
              ) : null}
            </li>
          );
        })}
      </ul>
      <p className="mt-4 max-w-md font-sans font-semibold text-base leading-6 text-muted-foreground">
        {messages.services.note}
      </p>
    </div>
  );
}
