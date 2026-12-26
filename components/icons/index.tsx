"use client";

import type { ComponentType } from "react";

import type { IconProps } from "./prequel-arrow-right";

export type IconComponent = ComponentType<IconProps>;

export {
  AnimatedIcon,
  useAnimatedIconContext,
  useIconVariants,
} from "./core";
export type {
  AnimatedIconProps,
  IconAnimationSet,
  IconTrigger,
  AnimatedSvgProps,
} from "./core";
export {
  ICON_VARIANTS,
  ICON_VARIANT_LABELS,
  ICON_VARIANT_SUFFIX,
  IconStyleProvider,
  isIconVariant,
  useIconPaint,
  useIconStyle,
} from "./style";
export type {
  IconVariant,
  IconWeight,
  IconRole,
  IconPalette,
  IconEmojiPalette,
  IconPaletteBundle,
  IconPaintApi,
} from "./style";

export type { IconProps } from "./prequel-arrow-right";

export { PrequelArrowDownIcon } from "./prequel-arrow-down";
export { PrequelArrowDownLeftIcon } from "./prequel-arrow-down-left";
export { PrequelArrowLeftIcon } from "./prequel-arrow-left";
export { PrequelArrowRightIcon } from "./prequel-arrow-right";
export { PrequelArrowUpRightIcon } from "./prequel-arrow-up-right";
export { PrequelBellIcon } from "./prequel-bell";
export { PrequelChipIcon } from "./prequel-chip";
export { PrequelClipboardIcon } from "./prequel-clipboard";
export { PrequelDatabaseIcon } from "./prequel-database";
export { PrequelDownloadIcon } from "./prequel-download";
export { PrequelFileIcon } from "./prequel-file";
export { PrequelFileTextIcon } from "./prequel-file-text";
export { PrequelFilmIcon } from "./prequel-film";
export { PrequelGlobeIcon } from "./prequel-globe";
export { PrequelHeartPulseIcon } from "./prequel-heart-pulse";
export { PrequelInboxIcon } from "./prequel-inbox";
export { PrequelLinkIcon } from "./prequel-link";
export { PrequelMessageIcon } from "./prequel-message";
export { PrequelMoonIcon } from "./prequel-moon";
export { PrequelMusicIcon } from "./prequel-music";
export { PrequelPlayIcon } from "./prequel-play";
export { PrequelPromptIcon } from "./prequel-prompt";
export { PrequelRefreshIcon } from "./prequel-refresh";
export { PrequelRepeatIcon } from "./prequel-repeat";
export { PrequelSafeIcon } from "./prequel-safe";
export { PrequelSearchIcon } from "./prequel-search";
export { PrequelSendIcon } from "./prequel-send";
export { PrequelServerIcon } from "./prequel-server";
export { PrequelSettingsIcon } from "./prequel-settings";
export { PrequelSparklesIcon } from "./prequel-sparkles";
export { PrequelStarIcon } from "./prequel-star";
export { PrequelSubtitlesIcon } from "./prequel-subtitles";
export { PrequelSunIcon } from "./prequel-sun";
export { PrequelTagIcon } from "./prequel-tag";
export { PrequelTrashIcon } from "./prequel-trash";
export { PrequelUploadIcon } from "./prequel-upload";
export { PrequelUserIcon } from "./prequel-user";
export { PrequelVolumeIcon } from "./prequel-volume";

// Stable site-wide names. PrequelUI Animate comes first; the universal signs it
// does not have (check, close, help, info, warning) come from Lucide, because a
// star or an arrow in their place would mislead.
export {
  AlertIcon,
  CheckIcon,
  CloseIcon,
  HelpIcon,
  InfoIcon,
} from "./signs";
export { PrequelSparklesIcon as PlusIcon } from "./prequel-sparkles";
export { PrequelArrowDownIcon as ChevronDownIcon } from "./prequel-arrow-down";
export { PrequelArrowDownIcon as ArrowDownIcon } from "./prequel-arrow-down";
export { PrequelClipboardIcon as CopyIcon } from "./prequel-clipboard";
export { PrequelArrowUpRightIcon as ShareIcon } from "./prequel-arrow-up-right";
export { PrequelVolumeIcon as MuteIcon } from "./prequel-volume";
export { PrequelClipboardIcon as PasteIcon } from "./prequel-clipboard";
export { PrequelDatabaseIcon as HardDriveIcon } from "./prequel-database";
export { PrequelMusicIcon as FileAudioIcon } from "./prequel-music";
export { PrequelFilmIcon as FileVideoIcon } from "./prequel-film";
export { PrequelHeartPulseIcon as AccessibilityIcon } from "./prequel-heart-pulse";
export { PrequelSettingsIcon as WrenchIcon } from "./prequel-settings";
export { PrequelSafeIcon as SaveIcon } from "./prequel-safe";
export { PrequelFilmIcon as VideoIcon } from "./prequel-film";
export { PrequelMusicIcon as AudioIcon } from "./prequel-music";
export { PrequelLinkIcon as LinkIcon } from "./prequel-link";
export { PrequelDownloadIcon as DownloadIcon } from "./prequel-download";
export { PrequelUploadIcon as UploadIcon } from "./prequel-upload";
export { PrequelRepeatIcon as RepeatIcon } from "./prequel-repeat";
export { PrequelRefreshIcon as RefreshIcon } from "./prequel-refresh";
export { PrequelSettingsIcon as SettingsIcon } from "./prequel-settings";
export { PrequelSparklesIcon as SparklesIcon } from "./prequel-sparkles";
export { PrequelSunIcon as SunIcon } from "./prequel-sun";
export { PrequelMoonIcon as MoonIcon } from "./prequel-moon";
export { PrequelArrowRightIcon as ArrowRightIcon } from "./prequel-arrow-right";

export function Spinner({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`mm-spinner inline-block size-4 rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}
