import { BUILD_VERSION } from "@/lib/version";

export const dynamic = "force-dynamic";

export function GET() {
  const version = process.env.BUILD_VERSION?.trim() || BUILD_VERSION;

  return Response.json(
    { version },
    { headers: { "Cache-Control": "no-store" } },
  );
}
