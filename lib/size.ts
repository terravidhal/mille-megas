// Sizes shown to visitors use decimal units, like phones and file managers.
export function formatSize(bytes: number, locale: string): string {
  const units = locale === "fr" ? ["Ko", "Mo", "Go"] : ["KB", "MB", "GB"];
  let value = Math.max(bytes, 1000) / 1000;
  let unit = 0;
  while (value >= 999.5 && unit < units.length - 1) {
    value /= 1000;
    unit += 1;
  }
  const digits = unit > 0 && value < 100 ? 1 : 0;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: digits }).format(value)}\u00a0${units[unit]}`;
}

// Estimated sizes move by a few percent between two requests for the same
// file, so a version only counts as lighter when the gap is clear.
export function isClearlyLighter(
  candidate: number | undefined,
  current: number | undefined,
): boolean {
  return Boolean(candidate && current && candidate < current * 0.85);
}
