// Build version embedded in the browser bundle at build time. A new deployment
// must set NEXT_PUBLIC_BUILD_VERSION so the value changes with the build.
export const BUILD_VERSION =
  process.env.NEXT_PUBLIC_BUILD_VERSION?.trim() || "dev";

// Raised on window when a new service worker is installed and the page is not
// running under its control yet. The update banner listens for it.
export const SERVICE_WORKER_UPDATE_EVENT = "mille-megas:sw-update";

// The update banner appears when the server reports a different build than the
// one this tab loaded. Both sides use "dev" by default, so local runs stay quiet.
export function isNewBuild(
  version: unknown,
  current: string = BUILD_VERSION,
): boolean {
  return (
    typeof version === "string" &&
    version.trim().length > 0 &&
    version.trim() !== current
  );
}
