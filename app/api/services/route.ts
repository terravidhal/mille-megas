import { getServerInfo } from "@/lib/auth";
import { BETA_SERVICES, resolveOpenServices } from "@/lib/services";

export const dynamic = "force-dynamic";

const DISCOVERY_TIMEOUT_MS = 4_000;

export async function GET() {
  try {
    const info = await getServerInfo(
      AbortSignal.timeout(DISCOVERY_TIMEOUT_MS),
    );

    return Response.json(
      {
        services: resolveOpenServices(info.services),
        source: "api",
        version: info.version,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return Response.json(
      {
        services: [...BETA_SERVICES],
        source: "static",
        version: null,
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  }
}
