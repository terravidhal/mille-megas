"use client";

import type { Messages } from "@/lib/messages";
import { AnimatedIcon, PlusIcon } from "./icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "./prequel/dropdown-menu";
import { ServiceList } from "./service-list";

export function PlatformsMenu({ messages }: { messages: Messages }) {
  return (
    <DropdownMenu align="start">
      <DropdownMenuTrigger
        aria-label={messages.header.platformsLabel}
        className="inline-flex items-center gap-2 rounded-lg py-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-border">
          <AnimatedIcon animateOnHover animation="hover">
            <PlusIcon className="size-3.5" />
          </AnimatedIcon>
        </span>
        <span className="font-sans font-bold text-sm sm:hidden">
          {messages.header.platformsShort}
        </span>
        <span className="hidden font-sans font-bold text-base sm:inline md:text-sm md:normal-case md:tracking-normal">
          {messages.header.platformsLabel}
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={10}
        role="dialog"
        aria-label={messages.header.platformsLabel}
        className="w-[min(680px,calc(100vw-1.5rem))] p-4 max-md:!fixed max-md:!inset-x-3 max-md:!top-[76px] max-md:!mt-0 max-md:!w-auto max-md:!translate-x-0 max-md:max-h-[calc(100dvh-84px)] max-md:overflow-y-auto"
      >
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-border pb-3">
          <h2 className="font-sans font-bold text-base text-foreground">
            {messages.services.title}
          </h2>
          <span className="font-sans font-bold text-sm text-muted-foreground">
            {messages.header.beta}
          </span>
        </div>
        <ServiceList messages={messages} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
