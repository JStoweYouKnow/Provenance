/**
 * Server-only environment configuration for production controls.
 */

export function getProvenanceApiKey(): string | undefined {
  const k = process.env.PROVENANCE_API_KEY?.trim();
  return k || undefined;
}

/**
 * Remote URL analysis (SSRF surface). In production, defaults off unless ALLOW_URL_ANALYSIS=true.
 * In development, defaults on unless explicitly disabled (developer ergonomics).
 */
export function isUrlAnalysisEnabled(): boolean {
  const v = process.env.ALLOW_URL_ANALYSIS?.trim().toLowerCase();
  if (v === "true" || v === "1") return true;
  if (v === "false" || v === "0") return false;
  return process.env.NODE_ENV !== "production";
}

export function isApiKeyConfigured(): boolean {
  return Boolean(getProvenanceApiKey());
}

export function getRateLimitConfig(): { windowMs: number; maxRequests: number } {
  const windowMs = Math.max(1000, parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? "60000", 10) || 60_000);
  const maxRequests = Math.max(1, parseInt(process.env.RATE_LIMIT_MAX_REQUESTS ?? "60", 10) || 60);
  return { windowMs, maxRequests };
}

export function isAuditLogEnabled(): boolean {
  return process.env.AUDIT_LOG !== "false";
}
