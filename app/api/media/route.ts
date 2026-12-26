import { handleMediaProxy } from "@/lib/api-proxy";

export function POST(request: Request) {
  return handleMediaProxy(request);
}
