// Replaces {name} placeholders in a translated string. Unknown placeholders are
// kept as-is so a missing value is visible instead of turning into "undefined".
export function fillTemplate(
  template: string,
  values: Record<string, string | number>,
): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    const value = values[key];
    return value === undefined ? match : String(value);
  });
}
