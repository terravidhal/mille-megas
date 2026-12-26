import { buildServiceWorker } from "@/lib/service-worker";
import { BUILD_VERSION } from "@/lib/version";

// Served from the site origin so the worker can own the whole scope. The build
// version is embedded in the bytes: a new deployment changes the script, which
// lets the browser detect the update and the page show its banner.
export function GET() {
  return new Response(buildServiceWorker(BUILD_VERSION), {
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
