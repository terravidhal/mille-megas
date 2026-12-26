import type { PickerItem } from "@/lib/api";
import { fillTemplate } from "@/lib/format";
import type { Messages } from "@/lib/messages";
import {
  filenameFromUrl,
  pickerAudioCover,
  pickerItemFilename,
  pickerItemThumbnail,
} from "@/lib/result";
import type { SaveAction, SaveTarget } from "@/lib/save";
import { SaveActionIcon, SaveControl } from "./save-control";
import { AnimatedIcon, AudioIcon, CheckIcon, VideoIcon } from "./icons";
import { Button } from "./prequel/button";

function audioActionLabel(action: SaveAction, messages: Messages): string {
  if (action === "share") return messages.states.save.share;
  if (action === "copy") return messages.states.save.copy;
  if (action === "ask") return messages.states.save.ask;
  return messages.picker.downloadAudio;
}

export function PickerResult({
  items,
  audio,
  audioFilename,
  action,
  messages,
  onActivate,
  onDone,
}: {
  items: PickerItem[];
  audio?: string;
  audioFilename?: string;
  action: SaveAction;
  messages: Messages;
  onActivate: (target: SaveTarget) => void;
  onDone: () => void;
}) {
  const audioName =
    audioFilename?.trim() || (audio ? filenameFromUrl(audio) : null);
  const audioCover = audio ? pickerAudioCover(items, audio) : null;

  return (
    <section
      aria-labelledby="picker-title"
      className="w-full"
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-md border border-border text-foreground">
          <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
            <VideoIcon className="size-4" />
          </AnimatedIcon>
        </span>
        <div className="min-w-0">
          <h2 id="picker-title" className="font-sans font-semibold text-base text-foreground">
            {messages.picker.title}
          </h2>
          <p className="mt-1 font-sans font-semibold text-base leading-5 text-muted-foreground">
            {fillTemplate(messages.picker.intro, { count: items.length })}
          </p>
        </div>
      </div>

      {items.length > 0 ? (
        <ul className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-3">
          {items.map((item, index) => {
            const filename = pickerItemFilename(item, index);
            const thumbnail = pickerItemThumbnail(item);
            const isAudio = item.type === "audio";

            return (
              <li key={`${item.url}-${index}`}>
                <SaveControl
                  action={action}
                  target={{ url: item.url, filename }}
                  label={fillTemplate(messages.picker.itemLabel, {
                    index: index + 1,
                  })}
                  onActivate={onActivate}
                  className="group relative block w-full overflow-hidden rounded-xl border border-border bg-secondary text-left outline-none transition focus-visible:ring-2 focus-visible:ring-ring/60"
                >
                  <span className="block aspect-square">
                    {thumbnail ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumbnail}
                        alt=""
                        loading="lazy"
                        className="size-full object-cover transition duration-300 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <span className="flex size-full items-center justify-center text-muted-foreground">
                        {isAudio ? (
                          <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                            <AudioIcon className="size-6" />
                          </AnimatedIcon>
                        ) : (
                          <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                            <VideoIcon className="size-6" />
                          </AnimatedIcon>
                        )}
                      </span>
                    )}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 right-2 flex size-7 items-center justify-center rounded-full bg-background/85 text-foreground opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100"
                  >
                    <SaveActionIcon action={action} className="size-3.5" />
                  </span>
                </SaveControl>
              </li>
            );
          })}
        </ul>
      ) : null}

      {audio ? (
        <div className="mt-4 flex flex-col gap-3 rounded-lg border border-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            {audioCover ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={audioCover}
                alt=""
                loading="lazy"
                className="size-10 shrink-0 rounded-md border border-border object-cover"
              />
            ) : (
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border text-foreground">
                <AnimatedIcon animateOnView animateOnViewOnce animation="hover">
                  <AudioIcon className="size-4" />
                </AnimatedIcon>
              </span>
            )}
            <p className="font-sans font-semibold text-base text-muted-foreground">
              {messages.picker.audioNote}
            </p>
          </div>
          <SaveControl
            action={action}
            target={{ url: audio, filename: audioName ?? "audio" }}
            label={messages.picker.downloadAudio}
            onActivate={onActivate}
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-lg bg-primary px-4 font-sans font-bold text-base text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
          >
            <SaveActionIcon action={action} className="size-4" />
            {audioActionLabel(action, messages)}
          </SaveControl>
        </div>
      ) : null}

      <div className="mt-5">
        <Button type="button" onClick={onDone}>
          <AnimatedIcon animateOnHover animateOnTap animation="hover">
            <CheckIcon className="size-4" />
          </AnimatedIcon>
          {messages.picker.done}
        </Button>
      </div>
    </section>
  );
}
