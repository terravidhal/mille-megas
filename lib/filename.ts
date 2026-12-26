import type { FilenameStyle } from "./request";

// A made-up sample that shows what each API filename style produces. The API
// always builds the real name; this only helps the settings page explain the
// choice without calling the server.
const SAMPLE_QUALITY = "1080p";
const SAMPLE_CODEC = "h264";
const SAMPLE_SERVICE = "youtube";
const SAMPLE_ID = "dQw4w9WgXcQ";

export interface FilenameSample {
  title: string;
  author: string;
}

export interface FilenamePreviews {
  video: string;
  audio: string;
}

export function filenamePreviews(
  style: FilenameStyle,
  sample: FilenameSample,
): FilenamePreviews {
  const readable = `${sample.title} - ${sample.author}`;

  switch (style) {
    case "classic":
      return {
        video: `${SAMPLE_SERVICE}_${SAMPLE_ID}_${SAMPLE_QUALITY}_${SAMPLE_CODEC}.mp4`,
        audio: `${SAMPLE_SERVICE}_${SAMPLE_ID}_audio.mp3`,
      };
    case "pretty":
      return {
        video: `${readable} (${SAMPLE_QUALITY}, ${SAMPLE_CODEC}, ${SAMPLE_SERVICE}).mp4`,
        audio: `${readable} (${SAMPLE_SERVICE}).mp3`,
      };
    case "nerdy":
      return {
        video: `${readable} (${SAMPLE_QUALITY}, ${SAMPLE_CODEC}, ${SAMPLE_SERVICE}, ${SAMPLE_ID}).mp4`,
        audio: `${readable} (${SAMPLE_SERVICE}, ${SAMPLE_ID}).mp3`,
      };
    case "basic":
    default:
      return {
        video: `${readable} (${SAMPLE_QUALITY}, ${SAMPLE_CODEC}).mp4`,
        audio: `${readable}.mp3`,
      };
  }
}
