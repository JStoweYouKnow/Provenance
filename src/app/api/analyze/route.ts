import { NextRequest, NextResponse } from "next/server";
import { writeFile, unlink, mkdir } from "fs/promises";
import path from "path";
import os from "os";
import { buildReport } from "@/app/lib/provenance-engine";
import type { AnalyzeResponse } from "@/app/lib/types";
import { SIGNATURE_DATABASE_VERSION } from "@/app/lib/model-signatures";

export const maxDuration = 60; // 60s timeout for large files
export const runtime = "nodejs";

const ALLOWED_MIME_TYPES = [
  "video/mp4",
  "video/quicktime",
  "video/webm",
  "video/x-matroska",
  "video/x-msvideo",
  "video/x-m4v",
  "video/mpeg",
  "video/ogg",
];

const MAX_FILE_SIZE = 500 * 1024 * 1024; // 500MB

/**
 * POST /api/analyze
 *
 * Accepts:
 *   - multipart/form-data with a "file" field (video upload)
 *   - application/json with { "url": "https://..." }
 *
 * Returns: AnalyzeResponse JSON
 */
export async function POST(request: NextRequest): Promise<NextResponse<AnalyzeResponse>> {
  const contentType = request.headers.get("content-type") ?? "";

  let tempPath: string | null = null;
  let originalFilename = "unknown.mp4";
  let mimeType = "video/mp4";

  try {
    // ── File Upload ──────────────────────────────────────────────────────────
    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return NextResponse.json(
          { success: false, error: "No file provided in form data." },
          { status: 400 }
        );
      }

      // Validate MIME type
      if (!ALLOWED_MIME_TYPES.includes(file.type) && !file.type.startsWith("video/")) {
        return NextResponse.json(
          {
            success: false,
            error: `Unsupported file type: ${file.type}. Please upload a video file.`,
          },
          { status: 415 }
        );
      }

      // Validate size
      if (file.size > MAX_FILE_SIZE) {
        return NextResponse.json(
          {
            success: false,
            error: `File too large (${(file.size / 1024 / 1024).toFixed(0)}MB). Maximum is 500MB.`,
          },
          { status: 413 }
        );
      }

      originalFilename = file.name;
      mimeType = file.type;

      // Write to temp file
      const tmpDir = path.join(os.tmpdir(), "provenance-tracer");
      await mkdir(tmpDir, { recursive: true });
      const ext = path.extname(file.name) || ".mp4";
      tempPath = path.join(tmpDir, `upload-${Date.now()}${ext}`);

      const buffer = Buffer.from(await file.arrayBuffer());
      await writeFile(tempPath, buffer);
    }

    // ── URL Analysis ──────────────────────────────────────────────────────────
    else if (contentType.includes("application/json")) {
      const body = await request.json();
      const url: string = body.url;

      if (!url || typeof url !== "string") {
        return NextResponse.json(
          { success: false, error: "No URL provided." },
          { status: 400 }
        );
      }

      // Validate URL
      let parsedUrl: URL;
      try {
        parsedUrl = new URL(url);
      } catch {
        return NextResponse.json(
          { success: false, error: "Invalid URL format." },
          { status: 400 }
        );
      }

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        return NextResponse.json(
          { success: false, error: "Only HTTP/HTTPS URLs are supported." },
          { status: 400 }
        );
      }

      originalFilename = path.basename(parsedUrl.pathname) || "remote-video.mp4";

      // Download the file
      const response = await fetch(url, {
        signal: AbortSignal.timeout(30_000),
      });

      if (!response.ok) {
        return NextResponse.json(
          { success: false, error: `Failed to fetch URL: HTTP ${response.status}` },
          { status: 400 }
        );
      }

      mimeType = response.headers.get("content-type")?.split(";")[0] ?? "video/mp4";

      const tmpDir = path.join(os.tmpdir(), "provenance-tracer");
      await mkdir(tmpDir, { recursive: true });
      const ext = path.extname(originalFilename) || ".mp4";
      tempPath = path.join(tmpDir, `url-${Date.now()}${ext}`);

      const buffer = Buffer.from(await response.arrayBuffer());
      await writeFile(tempPath, buffer);
    } else {
      return NextResponse.json(
        { success: false, error: "Content-Type must be multipart/form-data or application/json." },
        { status: 415 }
      );
    }

    // ── Run Analysis ──────────────────────────────────────────────────────────
    const report = await buildReport(tempPath, originalFilename, mimeType);

    return NextResponse.json({ success: true, report });
  } catch (err) {
    console.error("[provenance-tracer] Analysis error:", err);
    return NextResponse.json(
      {
        success: false,
        error: err instanceof Error ? err.message : "An unexpected error occurred during analysis.",
      },
      { status: 500 }
    );
  } finally {
    // Always clean up temp file
    if (tempPath) {
      await unlink(tempPath).catch(() => {});
    }
  }
}

/**
 * GET /api/analyze
 *
 * Returns API health check and capability info.
 */
export async function GET(): Promise<NextResponse> {
  return NextResponse.json({
    status: "ok",
    version: "0.1.0",
    signatureDatabaseVersion: SIGNATURE_DATABASE_VERSION,
    capabilities: {
      fileUpload: true,
      urlAnalysis: true,
      c2pa: true,
      exiftool: true,
      maxFileSizeMB: 500,
      supportedFormats: ["mp4", "mov", "webm", "mkv", "avi", "m4v", "mpeg"],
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
    },
  });
}
