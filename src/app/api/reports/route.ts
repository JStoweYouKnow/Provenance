/**
 * GET /api/reports
 *
 * List stored provenance reports from Vercel Blob.
 * Returns an empty list gracefully when blob storage is not configured.
 *
 * Query params:
 *   ?project=<name>   Filter by production/project name
 *   ?limit=<n>        Max results (default 50, max 200)
 *   ?cursor=<token>   Pagination cursor from a previous response
 *
 * Auth: same rules as POST /api/analyze (API key or session).
 */

import { NextRequest, NextResponse } from "next/server";
import { listStoredReports, reportStoreEnabled } from "@/app/lib/report-store";
import { verifyAnalyzeAccess } from "@/app/lib/analyze-access";

export const runtime = "nodejs";

export async function GET(request: NextRequest): Promise<NextResponse> {
  const access = await verifyAnalyzeAccess(request);
  if (!access.ok) {
    return NextResponse.json({ success: false, error: access.message }, { status: access.status });
  }

  const { searchParams } = new URL(request.url);
  const projectName = searchParams.get("project") ?? undefined;
  const rawLimit = parseInt(searchParams.get("limit") ?? "50", 10);
  const limit = Math.min(Math.max(1, isNaN(rawLimit) ? 50 : rawLimit), 200);
  const cursor = searchParams.get("cursor") ?? undefined;

  const result = await listStoredReports({ projectName, limit, cursor });

  return NextResponse.json({
    success: true,
    storageEnabled: reportStoreEnabled,
    ...result,
  });
}
