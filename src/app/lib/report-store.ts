/**
 * Server-side report persistence via Vercel Blob.
 *
 * Enabled when `BLOB_READ_WRITE_TOKEN` is set.  Gracefully no-ops when it is
 * not — local and self-hosted deployments continue to work unchanged.
 *
 * Storage layout:
 *   reports/<sha256>.json          Full ProvenanceReport JSON
 *   reports/index/<projectSlug>/   (virtual prefix for project-scoped listing)
 *
 * The blob for each report is public-readable so it can be shared by URL,
 * but listing requires the server-side token.
 */

import type { ProvenanceReport } from "./types";

const ENABLED = Boolean(process.env.BLOB_READ_WRITE_TOKEN);

export interface StoredReportSummary {
  url: string;
  sha256: string;
  filename: string;
  projectName?: string;
  verdict: string;
  confidence: number;
  detectedModel: string;
  analyzedAt: string;
  /** Size of the stored JSON blob in bytes */
  size: number;
}

function blobPath(sha256: string): string {
  return `reports/${sha256}.json`;
}

/**
 * Persist a completed report to Vercel Blob.
 * Returns the public URL or null if storage is not configured.
 */
export async function storeReport(report: ProvenanceReport): Promise<string | null> {
  if (!ENABLED) return null;
  try {
    const { put } = await import("@vercel/blob");
    const body = JSON.stringify(report);
    const { url } = await put(blobPath(report.contentSha256), body, {
      access: "public",
      contentType: "application/json",
      addRandomSuffix: false,
    });
    return url;
  } catch (err) {
    console.warn("[provenance] report-store: failed to persist report:", err);
    return null;
  }
}

/**
 * Retrieve a stored report by SHA-256.
 * Returns null when not found or storage is not configured.
 */
export async function getStoredReport(sha256: string): Promise<ProvenanceReport | null> {
  if (!ENABLED) return null;
  try {
    const { head } = await import("@vercel/blob");
    const meta = await head(blobPath(sha256));
    const res = await fetch(meta.url);
    if (!res.ok) return null;
    return (await res.json()) as ProvenanceReport;
  } catch {
    return null;
  }
}

/**
 * List stored reports, optionally filtered by project name.
 * Returns an empty array when storage is not configured or on error.
 */
export async function listStoredReports(opts?: {
  projectName?: string;
  limit?: number;
  cursor?: string;
}): Promise<{ summaries: StoredReportSummary[]; cursor?: string; hasMore: boolean }> {
  if (!ENABLED) return { summaries: [], hasMore: false };
  try {
    const { list } = await import("@vercel/blob");
    const res = await list({
      prefix: "reports/",
      limit: opts?.limit ?? 100,
      cursor: opts?.cursor,
    });

    const summaries: StoredReportSummary[] = [];

    await Promise.all(
      res.blobs.map(async (blob) => {
        try {
          const r = await fetch(blob.url);
          if (!r.ok) return;
          const report = (await r.json()) as ProvenanceReport;
          if (opts?.projectName && report.projectName !== opts.projectName) return;
          summaries.push({
            url: blob.url,
            sha256: report.contentSha256,
            filename: report.filename,
            projectName: report.projectName,
            verdict: report.verdict,
            confidence: report.confidence,
            detectedModel: report.detectedModel,
            analyzedAt: report.analyzedAt,
            size: blob.size,
          });
        } catch {
          // Skip unreadable blobs
        }
      })
    );

    // Sort newest-first
    summaries.sort((a, b) => b.analyzedAt.localeCompare(a.analyzedAt));

    return {
      summaries,
      cursor: res.cursor,
      hasMore: res.hasMore,
    };
  } catch (err) {
    console.warn("[provenance] report-store: list failed:", err);
    return { summaries: [], hasMore: false };
  }
}

export { ENABLED as reportStoreEnabled };
