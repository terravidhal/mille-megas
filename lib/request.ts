export type FetchMode = "auto" | "audio" | "mute";

export const FETCH_MODES = ["auto", "audio", "mute"] as const;

// Values accepted by the pinned API schema (commit b560379). The API also
// accepts 4320, but the beta deliberately stops at 2160.
export const VIDEO_QUALITIES = [
  "max",
  "2160",
  "1440",
  "1080",
  "720",
  "480",
  "360",
  "240",
  "144",
] as const;
export type VideoQuality = (typeof VIDEO_QUALITIES)[number];

export const VIDEO_CODECS = ["h264", "av1", "vp9"] as const;
export type VideoCodec = (typeof VIDEO_CODECS)[number];

export const VIDEO_CONTAINERS = ["auto", "mp4", "webm", "mkv"] as const;
export type VideoContainer = (typeof VIDEO_CONTAINERS)[number];

export const AUDIO_FORMATS = ["best", "mp3", "ogg", "wav", "opus"] as const;
export type AudioFormat = (typeof AUDIO_FORMATS)[number];

export const AUDIO_BITRATES = ["320", "256", "128", "96", "64", "8"] as const;
export type AudioBitrate = (typeof AUDIO_BITRATES)[number];

export const FILENAME_STYLES = [
  "classic",
  "basic",
  "pretty",
  "nerdy",
] as const;
export type FilenameStyle = (typeof FILENAME_STYLES)[number];

export const LOCAL_PROCESSING_MODES = [
  "disabled",
  "preferred",
  "forced",
] as const;
export type LocalProcessingMode = (typeof LOCAL_PROCESSING_MODES)[number];
export const DEFAULT_LOCAL_PROCESSING: LocalProcessingMode = "disabled";

export const DEFAULT_FILENAME_STYLE: FilenameStyle = "basic";
export const DEFAULT_SUBTITLE_LANG = "none";
export const DEFAULT_VIDEO_CODEC: VideoCodec = "h264";
export const DEFAULT_VIDEO_CONTAINER: VideoContainer = "auto";

export interface BuildRequestInput {
  url: string;
  mode: FetchMode;
  quality: VideoQuality;
  format: AudioFormat;
  bitrate: AudioBitrate;
  filenameStyle?: FilenameStyle;
  subtitleLang?: string;
  metadataEnabled?: boolean;
  service?: string;
  codec?: VideoCodec;
  container?: VideoContainer;
  allowH265?: boolean;
  convertGif?: boolean;
  betterAudio?: boolean;
  alwaysProxy?: boolean;
  localProcessing?: LocalProcessingMode;
}

export interface VideoRequestBody {
  url: string;
  downloadMode: "auto" | "mute";
  videoQuality: VideoQuality;
  filenameStyle: FilenameStyle;
  subtitleLang?: string;
  disableMetadata: boolean;
  localProcessing: LocalProcessingMode;
  alwaysProxy?: boolean;
  youtubeVideoCodec?: VideoCodec;
  youtubeVideoContainer?: VideoContainer;
  allowH265?: true;
  convertGif?: boolean;
}

export interface AudioRequestBody {
  url: string;
  downloadMode: "audio";
  audioFormat: AudioFormat;
  audioBitrate: AudioBitrate;
  filenameStyle: FilenameStyle;
  disableMetadata: boolean;
  localProcessing: LocalProcessingMode;
  alwaysProxy?: boolean;
  youtubeBetterAudio?: true;
}

export type RequestBody = VideoRequestBody | AudioRequestBody;

// Builds only the keys the pinned API schema accepts, and only the keys that
// can change the result for the service being fetched. Mute mode returns the
// picture without sound. Subtitles only make sense for video modes and are
// left out when the language is "none".
export function buildRequestBody(input: BuildRequestInput): RequestBody {
  const disableMetadata = !(input.metadataEnabled ?? true);
  const filenameStyle = input.filenameStyle ?? DEFAULT_FILENAME_STYLE;
  const service = input.service?.trim().toLowerCase();
  const alwaysProxy = input.alwaysProxy === true;
  const localProcessing = input.localProcessing ?? DEFAULT_LOCAL_PROCESSING;

  if (input.mode === "audio") {
    const body: AudioRequestBody = {
      url: input.url,
      downloadMode: "audio",
      audioFormat: input.format,
      audioBitrate: input.bitrate,
      filenameStyle,
      disableMetadata,
      localProcessing,
    };

    if (alwaysProxy) body.alwaysProxy = true;

    // youtubeBetterAudio is only read for YouTube audio requests.
    if (service === "youtube" && input.betterAudio) {
      body.youtubeBetterAudio = true;
    }

    return body;
  }

  const body: VideoRequestBody = {
    url: input.url,
    downloadMode: input.mode === "mute" ? "mute" : "auto",
    videoQuality: input.quality,
    filenameStyle,
    disableMetadata,
    localProcessing,
  };

  if (input.subtitleLang && input.subtitleLang !== DEFAULT_SUBTITLE_LANG) {
    body.subtitleLang = input.subtitleLang;
  }

  if (alwaysProxy) body.alwaysProxy = true;

  // Codec and container are YouTube-only values in the pinned API.
  if (service === "youtube") {
    body.youtubeVideoCodec = input.codec ?? DEFAULT_VIDEO_CODEC;
    body.youtubeVideoContainer = input.container ?? DEFAULT_VIDEO_CONTAINER;
  }

  // H.265 is only read by the TikTok extractor.
  if (service === "tiktok" && input.allowH265) {
    body.allowH265 = true;
  }

  // convertGif is only read by the Twitter/X extractor.
  if (service === "twitter") {
    body.convertGif = input.convertGif ?? true;
  }

  return body;
}
