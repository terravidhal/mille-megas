"use client";

import type { Messages } from "@/lib/messages";
import { AnimatedIcon, DownloadIcon } from "./icons";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "./prequel/dropdown-menu";
import { QueuePanel } from "./queue-panel";
import { useQueue } from "./queue-provider";

export function QueueButton({ messages }: { messages: Messages }) {
  const { items, isOpen, setOpen } = useQueue();
  const running = items.filter((item) => item.status === "loading").length;

  return (
    <DropdownMenu open={isOpen} onOpenChange={setOpen}>
      <DropdownMenuTrigger
        aria-label={messages.header.queueLabel}
        className="relative flex size-9 items-center justify-center rounded-full border border-border text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      >
        <AnimatedIcon animateOnHover animateOnTap animation="hover">
          <DownloadIcon className="size-4" />
        </AnimatedIcon>
        {items.length > 0 ? (
          <span className="absolute -right-1 -top-1 flex min-w-4 items-center justify-center rounded-full bg-primary px-1 font-sans font-bold text-sm leading-4 text-primary-foreground">
            {running > 0 ? running : items.length}
          </span>
        ) : null}
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={10}
        role="dialog"
        aria-label={messages.header.queueLabel}
        className="w-[min(380px,calc(100vw-1.5rem))] p-0 max-md:!fixed max-md:!inset-x-3 max-md:!top-[68px] max-md:!mt-0 max-md:!w-auto max-md:!translate-x-0 max-md:max-h-[calc(100dvh-84px)] max-md:overflow-y-auto"
      >
        <QueuePanel messages={messages} />
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
