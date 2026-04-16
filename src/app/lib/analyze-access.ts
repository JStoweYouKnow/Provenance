import type { NextRequest } from "next/server";
import { auth, isAuthEnabled } from "@/auth";
import { verifyAnalyzeApiKey } from "@/app/lib/request-auth";
import { getProvenanceApiKey } from "@/app/lib/server-config";
import { validateOrganization } from "@/app/lib/tenant-access";

export type AnalyzeSubject =
  | { type: "anonymous" }
  | { type: "api_key"; orgId?: string }
  | { type: "session"; userId: string; email?: string | null; orgId?: string };

export type AuthMode = "api_key" | "session" | "api_key_or_session";

function getAuthMode(): AuthMode {
  const m = process.env.PROVENANCE_AUTH_MODE?.trim().toLowerCase();
  if (m === "api_key" || m === "session" || m === "api_key_or_session") return m;
  return "api_key_or_session";
}

/**
 * Resolves who may call POST /api/analyze: API key, signed-in user, or (in dev) anonymous.
 */
export async function verifyAnalyzeAccess(
  request: NextRequest
): Promise<{ ok: true; subject: AnalyzeSubject } | { ok: false; status: number; message: string }> {
  const headerOrg = request.headers.get("x-organization-id")?.trim();
  const apiKeyOk = verifyAnalyzeApiKey(request).ok;
  const hasApiKeyEnv = Boolean(getProvenanceApiKey());
  const session = await auth();
  const mode = getAuthMode();

  const orgCheck = (sessionOrg?: string | null) =>
    validateOrganization(sessionOrg ?? undefined, headerOrg);

  if (mode === "session") {
    if (!isAuthEnabled) {
      return {
        ok: false,
        status: 500,
        message: "PROVENANCE_AUTH_MODE=session requires Auth.js (AUTH_SECRET + at least one OAuth/OIDC provider).",
      };
    }
    if (!session?.user?.id) {
      return { ok: false, status: 401, message: "Sign in required." };
    }
    const o = orgCheck(session.user.orgId);
    if (!o.ok) return o;
    return {
      ok: true,
      subject: {
        type: "session",
        userId: session.user.id,
        email: session.user.email,
        orgId: session.user.orgId ?? headerOrg,
      },
    };
  }

  if (mode === "api_key") {
    if (!hasApiKeyEnv) {
      return {
        ok: false,
        status: 500,
        message: "PROVENANCE_AUTH_MODE=api_key requires PROVENANCE_API_KEY.",
      };
    }
    if (!apiKeyOk) {
      return { ok: false, status: 401, message: "Invalid or missing API key." };
    }
    const o = orgCheck(undefined);
    if (!o.ok) return o;
    return { ok: true, subject: { type: "api_key", orgId: headerOrg } };
  }

  /* api_key_or_session */
  if (!hasApiKeyEnv && !isAuthEnabled) {
    return { ok: true, subject: { type: "anonymous" } };
  }

  if (hasApiKeyEnv && apiKeyOk) {
    const o = orgCheck(undefined);
    if (!o.ok) return o;
    return { ok: true, subject: { type: "api_key", orgId: headerOrg } };
  }

  if (isAuthEnabled && session?.user?.id) {
    const o = orgCheck(session.user.orgId);
    if (!o.ok) return o;
    return {
      ok: true,
      subject: {
        type: "session",
        userId: session.user.id,
        email: session.user.email,
        orgId: session.user.orgId ?? headerOrg,
      },
    };
  }

  if (hasApiKeyEnv || isAuthEnabled) {
    return {
      ok: false,
      status: 401,
      message: "Authentication required: use a valid API key (X-API-Key / Authorization: Bearer) or sign in.",
    };
  }

  return { ok: true, subject: { type: "anonymous" } };
}
