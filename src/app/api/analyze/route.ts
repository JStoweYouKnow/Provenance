import { NextRequest, NextResponse } from "next/server";
import { writeFile, unlink, mkdir } from "fs/promises";
import path from "path";
import os from "os";
import { randomUUID } from "node:crypto";
import { buildReport } from "@/app/lib/provenance-engine";
import type { AnalyzeResponse } from "@/app/lib/types";
import { SIGNATURE_DATABASE_VERSION } from "@/app/lib/model-signatures";
import { downloadHttpUrlToFile } from "@/app/lib/remote-fetch";
import { UrlSafetyError, validateRemoteHttpUrl } from "@/app/lib/url-safety";
import { auditLog, auditFieldsFromSubject } from "@/app/lib/audit-log";
import { consumeRateLimit } from "@/app/lib/rate-limit-distributed";
import { verifyAnalyzeAccess } from "@/app/lib/analyze-access";
import { getClientIp } from "@/app/lib/request-auth";
import { getRateLimitConfig, isUrlAnalysisEnabled } from "@/app/lib/server-config";
import { getPublicCapabilitiesJson } from "@/app/lib/public-capabilities";
import { deliverWebhook } from "@/app/lib/webhook";
import { storeReport } from "@/app/lib/report-store";

export const maxDuration = 60;
export const runtime = "nodejs";

const ALLOWED_MIME_TYPES = [
  // Standard video
  "video/mp4",
  "video/quicktime",   // MOV — also used for ProRes, ARRIRAW-in-MOV
  "video/webm",
  "video/x-matroska",
  "video/x-msvideo",
  "video/x-m4v",
  "video/mpeg",
  "video/ogg",
  // Professional broadcast / cinema containers
  "video/mxf",         // MXF — standard for broadcast, ARRI, RED, Sony Venice
  "video/x-mxf",
  "application/mxf",
  "video/x-ms-wmv",
  "video/x-flv",
  // Images
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "image/tiff",
  "image/x-tiff",
  "image/avif",
  // Professional image formats
  "image/x-exr",       // OpenEXR — VFX reference frames
  "image/x-dpx",       // DPX — film scan standard
  "image/x-adobe-dng", // DNG — digital negative
];

const MAX_FILE_SIZE = 500 * 1024 * 1024;
const URL_FETCH_TIMEOUT_MS = 30_000;
const TMP_SUBDIR = "provenance-media";

const IS_PRODUCTION = process.env.NODE_ENV === "production";

function safeClientFilename(name: string): string {
  const base = path.basename(name).trim() || "upload";
  return base.replace(/[^\w.\-()[\] %]+/g, "_").slice(0, 240);
}

function clientErrorMessage(err: unknown): string {
  if (err instanceof UrlSafetyError) return err.message;
  if (err instanceof Error && err.name === "UrlSafetyError") return err.message;
  if (!IS_PRODUCTION && err instanceof Error) return err.message;
  return "Analysis failed. Please try again or contact support with the request ID.";
}

/**
 * POST /api/analyze
 *
 * Auth: API key, signed-in user (Auth.js), or (dev) anonymous when neither is configured.
 * See SECURITY.md and .env.example.
 */
export async function POST(request: NextRequest): Promise<NextResponse<AnalyzeResponse>> {
  const requestId = request.headers.get("x-request-id") ?? randomUUID();
  const clientIp = getClientIp(request);

  const { windowMs } = getRateLimitConfig();
  const rl = await consumeRateLimit(`analyze:${clientIp}`);
  if (!rl.allowed) {
    auditLog({
      event: "analyze",
      requestId,
      clientIp,
      outcome: "denied",
      reason: "rate_limit",
    });
    return NextResponse.json(
      { success: false, error: "Too many requests. Please wait and try again." },
      {
        status: 429,
        headers: {
          "x-request-id": requestId,
          "Retry-After": String(Math.ceil(windowMs / 1000)),
        },
      }
    );
  }

  const access = await verifyAnalyzeAccess(request);
  if (!access.ok) {
    auditLog({
      event: "analyze",
      requestId,
      clientIp,
      outcome: "denied",
      reason: "unauthorized",
    });
    const headers: Record<string, string> = { "x-request-id": requestId };
    if (access.status === 401) {
      headers["WWW-Authenticate"] = 'Bearer realm="provenance"';
    }
    return NextResponse.json({ success: false, error: access.message }, { status: access.status, headers });
  }

  const subject = access.subject;

  // Optional studio production / job label forwarded from the client
  const rawProjectName = request.headers.get("x-project-name") ?? "";
  const projectName = rawProjectName.trim().slice(0, 120) || undefined;

  // Optional webhook for pipeline integrations (Shotgrid, Frame.io, etc.)
  const webhookUrl = request.headers.get("x-webhook-url") ?? "";
  const webhookSecret = request.headers.get("x-webhook-secret") ?? null;

  const contentType = request.headers.get("content-type") ?? "";

  if (contentType.includes("application/json") && !isUrlAnalysisEnabled()) {
    auditLog({
      event: "analyze",
      requestId,
      clientIp,
      outcome: "denied",
      reason: "url_analysis_disabled",
      ...auditFieldsFromSubject(subject),
    });
    return NextResponse.json(
      {
        success: false,
        error:
          "Remote URL analysis is disabled by server policy. Upload a file instead, or ask your administrator to enable ALLOW_URL_ANALYSIS.",
      },
      { status: 403, headers: { "x-request-id": requestId } }
    );
  }

  let tempPath: string | null = null;
  let originalFilename = "unknown.mp4";
  let mimeType = "video/mp4";
  let analyzeMode: "upload" | "url" = "upload";

  try {
    if (contentType.includes("multipart/form-data")) {
      analyzeMode = "upload";
      const formData = await request.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        auditLog({
          event: "analyze",
          requestId,
          clientIp,
          outcome: "client_error",
          reason: "missing_file",
          mode: "upload",
          ...auditFieldsFromSubject(subject),
        });
        return NextResponse.json(
          { success: false, error: "No file provided in form data." },
          { status: 400, headers: { "x-request-id": requestId } }
        );
      }

      if (!ALLOWED_MIME_TYPES.includes(file.type) && !file.type.startsWith("video/") && !file.type.startsWith("image/")) {
        auditLog({
          event: "analyze",
          requestId,
          clientIp,
          outcome: "client_error",
          reason: "unsupported_mime",
          mode: "upload",
          ...auditFieldsFromSubject(subject),
        });
        return NextResponse.json(
          {
            success: false,
            error: `Unsupported file type: ${file.type}. Please upload a video or image file.`,
          },
          { status: 415, headers: { "x-request-id": requestId } }
        );
      }

      if (file.size > MAX_FILE_SIZE) {
        auditLog({
          event: "analyze",
          requestId,
          clientIp,
          outcome: "client_error",
          reason: "file_too_large",
          mode: "upload",
          ...auditFieldsFromSubject(subject),
        });
        return NextResponse.json(
          {
            success: false,
            error: `File too large (${(file.size / 1024 / 1024).toFixed(0)}MB). Maximum is 500MB.`,
          },
          { status: 413, headers: { "x-request-id": requestId } }
        );
      }

      originalFilename = safeClientFilename(file.name);
      mimeType = file.type;

      const tmpDir = path.join(os.tmpdir(), TMP_SUBDIR);
      await mkdir(tmpDir, { recursive: true });
      const ext = path.extname(originalFilename) || ".mp4";
      tempPath = path.join(tmpDir, `upload-${randomUUID()}${ext}`);

      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(tempPath, buffer);
    } else if (contentType.includes("application/json")) {
      analyzeMode = "url";
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        auditLog({
          event: "analyze",
          requestId,
          clientIp,
          outcome: "client_error",
          reason: "invalid_json",
          mode: "url",
          ...auditFieldsFromSubject(subject),
        });
        return NextResponse.json(
          { success: false, error: "Invalid JSON body." },
          { status: 400, headers: { "x-request-id": requestId } }
        );
      }

      const url =
        body && typeof body === "object" && body !== null && "url" in body
          ? (body as { url: unknown }).url
          : undefined;

      if (typeof url !== "string" || !url.trim()) {
        auditLog({
          event: "analyze",
          requestId,
          clientIp,
          outcome: "client_error",
          reason: "missing_url",
          mode: "url",
          ...auditFieldsFromSubject(subject),
        });
        return NextResponse.json(
          { success: false, error: "No URL provided." },
          { status: 400, headers: { "x-request-id": requestId } }
        );
      }

      await validateRemoteHttpUrl(url.trim(), MAX_FILE_SIZE);

      originalFilename =
        safeClientFilename(path.basename(new URL(url.trim()).pathname) || "remote-video.mp4") || "remote-video.mp4";

      const tmpDir = path.join(os.tmpdir(), TMP_SUBDIR);
      await mkdir(tmpDir, { recursive: true });
      const ext = path.extname(originalFilename) || ".mp4";
      tempPath = path.join(tmpDir, `url-${randomUUID()}${ext}`);

      const { contentType: remoteCt } = await downloadHttpUrlToFile(url.trim(), tempPath, {
        maxBytes: MAX_FILE_SIZE,
        fetchTimeoutMs: URL_FETCH_TIMEOUT_MS,
        maxRedirects: 5,
      });

      mimeType = remoteCt.split(";")[0]?.trim() ?? "video/mp4";

      if (!ALLOWED_MIME_TYPES.includes(mimeType) && !mimeType.startsWith("video/") && !mimeType.startsWith("image/")) {
        await unlink(tempPath).catch(() => {});
        tempPath = null;
        auditLog({
          event: "analyze",
          requestId,
          clientIp,
          outcome: "client_error",
          reason: "unsupported_remote_mime",
          mode: "url",
          ...auditFieldsFromSubject(subject),
        });
        return NextResponse.json(
          {
            success: false,
            error: `Unsupported Content-Type from URL: ${mimeType}. Expected video or allowed image types.`,
          },
          { status: 415, headers: { "x-request-id": requestId } }
        );
      }
    } else {
      auditLog({
        event: "analyze",
        requestId,
        clientIp,
        outcome: "client_error",
        reason: "bad_content_type",
        ...auditFieldsFromSubject(subject),
      });
      return NextResponse.json(
        { success: false, error: "Content-Type must be multipart/form-data or application/json." },
        { status: 415, headers: { "x-request-id": requestId } }
      );
    }

    const report = await buildReport(tempPath, originalFilename, mimeType);
    if (projectName) report.projectName = projectName;

    auditLog({
      event: "analyze",
      requestId,
      clientIp,
      outcome: "success",
      mode: analyzeMode,
      ...auditFieldsFromSubject(subject),
    });

    // Persist to Vercel Blob (optional — no-op when BLOB_READ_WRITE_TOKEN not set)
    void storeReport(report);

    // Fire-and-forget webhook delivery for pipeline integrations
    if (webhookUrl) {
      void deliverWebhook(webhookUrl, webhookSecret, {
        event: "analysis.complete",
        requestId,
        report,
      });
    }

    return NextResponse.json(
      { success: true, report },
      { headers: { "x-request-id": requestId } }
    );
  } catch (err) {
    const status = err instanceof UrlSafetyError ? 400 : 500;
    const message = clientErrorMessage(err);
    console.error(`[provenance] analysis failed requestId=${requestId}`, err);

    auditLog({
      event: "analyze",
      requestId,
      clientIp,
      outcome: status >= 500 ? "server_error" : "client_error",
      reason: err instanceof Error ? err.name : "unknown",
      mode: analyzeMode,
      ...auditFieldsFromSubject(subject),
    });

    return NextResponse.json(
      {
        success: false,
        error: message,
        ...(IS_PRODUCTION ? {} : { requestId }),
      },
      { status, headers: { "x-request-id": requestId } }
    );
  } finally {
    if (tempPath) {
      await unlink(tempPath).catch(() => {});
    }
  }
}

/**
 * GET /api/analyze
 *
 * Public capability flags (no secrets).
 */
export async function GET(): Promise<NextResponse> {
  const caps = getPublicCapabilitiesJson();
  return NextResponse.json({
    status: "ok",
    service: "provenance",
    version: "0.1.0",
    signatureDatabaseVersion: SIGNATURE_DATABASE_VERSION,
    capabilities: caps,
  });
}
