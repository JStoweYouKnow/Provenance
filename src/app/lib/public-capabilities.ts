import { isAuthEnabled } from "@/auth";
import {
  getProvenanceApiKey,
  getRateLimitConfig,
  isApiKeyConfigured,
  isUrlAnalysisEnabled,
} from "@/app/lib/server-config";
import { getAllowedOrgIds } from "@/app/lib/tenant-access";

function authMode(): string {
  return process.env.PROVENANCE_AUTH_MODE?.trim().toLowerCase() || "api_key_or_session";
}

/** True when the UI should block analysis until API key or session is present. */
export function clientRequiresCredential(): boolean {
  const mode = authMode();
  if (mode === "session") return true;
  if (mode === "api_key") return isApiKeyConfigured();
  return isApiKeyConfigured() || isAuthEnabled;
}

export function getPublicCapabilitiesJson() {
  const { windowMs, maxRequests } = getRateLimitConfig();
  const mode = authMode();
  const orgAllowlist = getAllowedOrgIds();

  return {
    fileUpload: true,
    urlAnalysis: isUrlAnalysisEnabled(),
    /** @deprecated use requireCredential + authMode */
    requireAuth: isApiKeyConfigured(),
    requireCredential: clientRequiresCredential(),
    authMode: mode,
    sessionAuthAvailable: isAuthEnabled,
    apiKeyConfigured: Boolean(getProvenanceApiKey()),
    organizationAllowlistEnabled: Boolean(orgAllowlist?.length),
    rateLimitPerIp: {
      windowMs,
      maxRequests,
    },
    distributedRateLimit: Boolean(
      process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()
    ),
    c2pa: true,
    exiftool: true,
    maxFileSizeMB: 500,
    supportedFormats: [
      "mp4",
      "mov",
      "webm",
      "mkv",
      "avi",
      "m4v",
      "mpeg",
      "jpg",
      "jpeg",
      "png",
      "webp",
      "heic",
      "tiff",
    ],
    reportFields: [
      "signatureVersion",
      "evidenceQuality",
      "evidenceSummary",
      "verdict",
      "filesystemObserved",
      "metadataDates",
      "contentSha256",
      "consistencyWarnings",
      "metadata.technical",
    ],
  };
}
