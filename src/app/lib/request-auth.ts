import type { NextRequest } from "next/server";
import { getProvenanceApiKey } from "./server-config";

/**
 * Best-effort client IP for rate limiting and audit (trust your edge to set X-Forwarded-For).
 */
export function getClientIp(request: NextRequest): string {
  const xff = request.headers.get("x-forwarded-for");
  if (xff) {
    const first = xff.split(",")[0]?.trim();
    if (first) return first;
  }
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real;
  return request.headers.get("cf-connecting-ip")?.trim() ?? "unknown";
}

export function verifyAnalyzeApiKey(request: NextRequest): { ok: true } | { ok: false } {
  const expected = getProvenanceApiKey();
  if (!expected) return { ok: true };

  const auth = request.headers.get("authorization");
  const bearer = auth?.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : undefined;
  const headerKey = request.headers.get("x-api-key")?.trim();

  if (bearer === expected || headerKey === expected) {
    return { ok: true };
  }
  return { ok: false };
}
