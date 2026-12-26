"use client";

import type { Messages } from "@/lib/messages";
import type { SaveAction, SaveCapabilities, SaveTarget } from "@/lib/save";
import { AnimatedIcon, CopyIcon, DownloadIcon, ShareIcon } from "./icons";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
} from "./prequel/dialog";

type ChoiceAction = Exclude<SaveAction, "ask">;

const choiceClass =
  "flex w-full items-start gap-3 rounded-xl border border-border px-4 py-3.5 text-left transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50";

function SaveChoice({
  action,
  title,
  hint,
  onChoose,
}: {
  action: ChoiceAction;
  title: string;
  hint: string;
  onChoose: (action: ChoiceAction) => void;
}) {
  const Icon =
    action === "download" ? DownloadIcon : action === "share" ? ShareIcon : CopyIcon;

  return (
    <button type="button" onClick={() => onChoose(action)} className={choiceClass}>
      <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-foreground">
        <AnimatedIcon animateOnHover animateOnTap animation="hover">
          <Icon className="size-4" />
        </AnimatedIcon>
      </span>
      <span className="min-w-0">
        <span className="block font-sans font-semibold text-sm text-foreground">{title}</span>
        <span className="mt-0.5 block font-sans font-semibold text-sm leading-5 text-muted-foreground">
          {hint}
        </span>
      </span>
    </button>
  );
}

export function SaveDialog({
  target,
  capabilities,
  messages,
  onClose,
  onChoose,
}: {
  target: SaveTarget | null;
  capabilities: SaveCapabilities;
  messages: Messages;
  onClose: () => void;
  onChoose: (action: ChoiceAction) => void;
}) {
  const copy = messages.states.saveDialog;

  return (
    <Dialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        aria-labelledby="save-dialog-title"
        closeLabel={copy.close}
        overlayLabel={copy.close}
      >
        <DialogTitle id="save-dialog-title">{copy.title}</DialogTitle>
        <DialogDescription>{copy.intro}</DialogDescription>

        {target ? (
          <p className="mt-3 break-all rounded-md border border-border bg-background px-3 py-2 font-sans font-semibold text-sm text-muted-foreground">
            {target.filename}
          </p>
        ) : null}

        <div className="mt-4 space-y-2">
          <SaveChoice
            action="download"
            title={copy.download}
            hint={copy.downloadHint}
            onChoose={onChoose}
          />
          {capabilities.share ? (
            <SaveChoice
              action="share"
              title={copy.share}
              hint={copy.shareHint}
              onChoose={onChoose}
            />
          ) : null}
          {capabilities.copy ? (
            <SaveChoice
              action="copy"
              title={copy.copy}
              hint={copy.copyHint}
              onChoose={onChoose}
            />
          ) : null}
        </div>

        {capabilities.isIOS ? (
          <div className="mt-4 rounded-xl border border-border px-4 py-3.5">
            <p className="font-sans font-semibold text-base text-foreground">{copy.iosTitle}</p>
            <ol className="mt-2 list-decimal space-y-1.5 pl-4 font-sans font-semibold text-sm leading-5 text-muted-foreground">
              {copy.iosSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <p className="mt-2 font-sans font-semibold text-sm leading-5 text-muted-foreground">
              {copy.iosLargeNote}
            </p>
          </div>
        ) : null}

        <DialogFooter>
          <DialogClose className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-4 font-sans font-semibold text-base text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50">
            {copy.close}
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
