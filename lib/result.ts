import type { PickerItem } from "./api";

const TYPE_EXTENSIONS: Record<string, string> = {
  photo: "jpg",
  image: "jpg",
  video: "mp4",
  gif: "gif",
  audio: "mp3",
};

export function extensionForType(type: string | undefined): string | null {
  if (!type) return null;
  return TYPE_EXTENSIONS[type.toLowerCase()] ?? null;
}

export function filenameFromUrl(url: string): string | null {
  let pathname: string;
  try {
    pathname = new URL(url).pathname;
  } catch {
    return null;
  }

  const base = pathname.split("/").filter(Boolean).pop();
  if (!base) return null;

  try {
    return decodeURIComponent(base) || null;
  } catch {
    return base;
  }
}

export function hasFileExtension(name: string): boolean {
  return /\.[a-z0-9]{1,5}$/i.test(name);
}

export function pickerItemFilename(item: PickerItem, index: number): string {
  const fromUrl = filenameFromUrl(item.url);
  const extension = extensionForType(item.type);

  if (fromUrl) {
    if (hasFileExtension(fromUrl) || !extension) return fromUrl;
    return `${fromUrl}.${extension}`;
  }

  return `media-${index + 1}.${extension ?? "bin"}`;
}

export function pickerItemThumbnail(item: PickerItem): string | null {
  if (item.thumbUrl) return item.thumbUrl;
  if (item.thumb) return item.thumb;
  if (item.type === "photo" || item.type === "image") return item.url;
  return null;
}

// The audio track in a picker sometimes ships with the cover art as a normal
// picker item. Prefer the item that points at the audio URL, then any audio
// item, and fall back to the first thumbnail so the audio block still has art.
export function pickerAudioCover(
  items: PickerItem[],
  audioUrl?: string,
): string | null {
  const ordered = audioUrl
    ? [
        ...items.filter((item) => item.url === audioUrl),
        ...items.filter((item) => item.url !== audioUrl),
      ]
    : items;

  const audioItems = ordered.filter((item) => item.type === "audio");
  for (const item of [...audioItems, ...ordered]) {
    const thumbnail = pickerItemThumbnail(item);
    if (thumbnail) return thumbnail;
  }

  return null;
}
