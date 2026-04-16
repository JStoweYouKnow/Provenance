import { NextResponse } from "next/server";
import { isAuthEnabled } from "@/auth";
import { SIGNATURE_DATABASE_VERSION } from "@/app/lib/model-signatures";

const started = Date.now();

/**
 * Liveness / readiness probe for orchestrators (K8s, Fly, etc.).
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    ok: true,
    service: "provenance",
    uptimeMs: Date.now() - started,
    signatureDatabaseVersion: SIGNATURE_DATABASE_VERSION,
    authConfigured: isAuthEnabled,
  });
}
