/**
 * PROVENANCE ENGINE
 *
 * Orchestrates metadata extraction, C2PA parsing, and model matching to
 * produce a ProvenanceReport for a given video file path.
 *
 * Architecture:
 *   extractMetadata()  → VideoMetadata (via exiftool)
 *   checkC2PA()        → C2PAManifest  (via c2pa-node)
 *   matchModels()      → scored model candidates
 *   buildReport()      → ProvenanceReport
 */

import path from "path";
import type {
  ProvenanceReport,
  VideoMetadata,
  C2PAManifest,
  DetectionSignal,
  AlternativeModel,
  Verdict,
} from "./types";
import { MODEL_SIGNATURES, HUMAN_INDICATORS } from "./model-signatures";

// ─── Metadata Extraction ──────────────────────────────────────────────────────

export async function extractMetadata(filePath: string): Promise<VideoMetadata> {
  // Dynamically import exiftool to avoid bundler issues
  const { ExifTool } = await import("exiftool-vendored");
  const exiftool = new ExifTool({ taskTimeoutMillis: 15000 });

  try {
    const tags = await exiftool.read(filePath);
    const raw: Record<string, string> = {};

    // Flatten all tags into raw key-value strings
    for (const [key, val] of Object.entries(tags)) {
      if (val !== undefined && val !== null) {
        raw[key] = String(val);
      }
    }

    // Helper to safely get a string value
    const get = (key: string): string | undefined =>
      raw[key] ? String(raw[key]) : undefined;

    // Duration formatting
    const durationSec = tags.Duration as number | undefined;
    const formatDuration = (sec?: number): string | undefined => {
      if (!sec) return undefined;
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    };

    // File size formatting
    const sizeBytes = tags.FileSize as number | undefined;
    const formatSize = (bytes?: number): string | undefined => {
      if (!bytes) return undefined;
      if (bytes > 1_000_000_000) return `${(bytes / 1_000_000_000).toFixed(1)} GB`;
      if (bytes > 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} MB`;
      return `${(bytes / 1_000).toFixed(0)} KB`;
    };

    const width = tags.ImageWidth as number | undefined;
    const height = tags.ImageHeight as number | undefined;
    const frameRate = tags.VideoFrameRate as number | undefined;

    return {
      container: get("FileType"),
      codec: get("VideoCodec") || get("CompressorID"),
      audioCodec: get("AudioCodec"),
      resolution:
        width && height ? `${width}×${height}` : get("ImageSize"),
      width,
      height,
      duration: formatDuration(durationSec),
      durationSeconds: durationSec,
      fps: frameRate ? `${frameRate}fps` : undefined,
      bitrate: get("AvgBitrate"),
      fileSize: formatSize(sizeBytes),
      fileSizeBytes: sizeBytes,
      createdAt: get("CreateDate") || get("DateTimeOriginal"),
      modifiedAt: get("ModifyDate"),

      xmpCreatorTool: get("CreatorTool"),
      xmpSource: get("Source"),
      xmpDescription: get("Description"),
      xmpRights: get("Rights"),
      xmpSubject: get("Subject"),

      exifSoftware: get("Software"),
      exifMake: get("Make"),
      exifModel: get("CameraModelName") || get("Model"),
      gpsLatitude: get("GPSLatitude"),
      gpsLongitude: get("GPSLongitude"),

      iptcCategory: get("Category"),
      iptcSpecialInstructions: get("SpecialInstructions"),
      iptcCredit: get("Credit"),

      qtSoftware: get("HandlerDescription") || get("Software"),
      containerTitle: get("Title"),
      containerComment: get("Comment"),
      containerEncoder: get("Encoder"),

      raw,
    };
  } finally {
    await exiftool.end();
  }
}

// ─── C2PA Parsing ─────────────────────────────────────────────────────────────

export async function checkC2PA(filePath: string): Promise<C2PAManifest> {
  try {
    // Attempt to import c2pa-node (optional dep)
    const c2pa = await import("c2pa-node").catch(() => null);
    if (!c2pa) {
      return { present: false };
    }

    const { createC2pa } = c2pa;
    const client = createC2pa();
    const result = await client.read({ path: filePath });

    if (!result || !result.active_manifest) {
      return { present: false };
    }

    const manifest = result.active_manifest;
    const sigInfo = manifest.signature_info;

    return {
      present: true,
      issuer: sigInfo?.issuer ?? undefined,
      claimGenerator: manifest.claim_generator ?? undefined,
      signedAt: sigInfo?.time ?? undefined,
      actions: manifest.assertions
        ?.filter((a: { label: string }) => a.label?.includes("c2pa.actions"))
        ?.flatMap((a: { data: { actions?: Array<{ action: string }> } }) => 
          a.data?.actions?.map((ac: { action: string }) => ac.action) ?? []),
      assertions: manifest.assertions,
    };
  } catch {
    // C2PA not present or parse error — not a failure condition
    return { present: false };
  }
}

// ─── Model Matching ───────────────────────────────────────────────────────────

interface ModelScore {
  modelId: string;
  score: number;
  maxScore: number;
  signals: DetectionSignal[];
}

function matchModel(
  modelSig: typeof MODEL_SIGNATURES[0],
  metadata: VideoMetadata,
  c2pa: C2PAManifest
): ModelScore {
  let score = 0;
  const maxScore = modelSig.tags.reduce((acc, t) => acc + t.weight, 0);
  const signals: DetectionSignal[] = [];

  // Inject C2PA issuer into raw for matching
  const rawWithC2PA: Record<string, string> = {
    ...metadata.raw,
  };
  if (c2pa.present && c2pa.issuer) {
    rawWithC2PA["C2PA:Issuer"] = c2pa.issuer;
  }

  for (const tag of modelSig.tags) {
    const value =
      tag.field === "raw" && tag.rawKey
        ? rawWithC2PA[tag.rawKey]
        : undefined;

    if (!value) continue;

    const pattern =
      typeof tag.pattern === "string"
        ? new RegExp(tag.pattern, "i")
        : tag.pattern;

    if (pattern.test(value)) {
      score += tag.weight;
      signals.push({
        level: tag.weight >= 9 ? "high" : tag.weight >= 5 ? "med" : "low",
        text: tag.description + ".",
        source: tag.rawKey ?? tag.field,
        fieldKey: tag.rawKey,
        fieldValue: value,
      });
    }
  }

  return { modelId: modelSig.id, score, maxScore, signals };
}

function humanScore(metadata: VideoMetadata): number {
  let score = 0;
  for (const indicator of HUMAN_INDICATORS) {
    const val = metadata.raw[indicator.rawKey];
    if (!val) continue;
    if (indicator.pattern.test(val)) {
      score += indicator.weight;
    }
  }
  return score;
}

// ─── Report Builder ───────────────────────────────────────────────────────────

export async function buildReport(
  filePath: string,
  originalFilename: string,
  mimeType: string
): Promise<ProvenanceReport> {
  const startMs = Date.now();

  // Run extraction and C2PA check in parallel
  const [metadata, c2pa] = await Promise.all([
    extractMetadata(filePath),
    checkC2PA(filePath),
  ]);

  // Score every model
  const scores: ModelScore[] = MODEL_SIGNATURES.map((sig) =>
    matchModel(sig, metadata, c2pa)
  );

  // Score human indicators
  const hScore = humanScore(metadata);

  // Sort by score descending
  const ranked = scores
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  const topModel = ranked[0];
  const humanMaxScore = HUMAN_INDICATORS.reduce((a, i) => a + i.weight, 0);

  // Determine verdict
  let verdict: Verdict = "unknown";
  let confidence = 0;
  let detectedModel = "No AI model detected";
  let detectedTool = "Unknown";
  let signals: DetectionSignal[] = [];
  let alternatives: AlternativeModel[] = [];

  const hasC2PA = c2pa.present;
  const humanConfidence = Math.round((hScore / humanMaxScore) * 100);

  if (topModel && topModel.score > 0) {
    const sig = MODEL_SIGNATURES.find((s) => s.id === topModel.modelId)!;
    const rawConfidence = (topModel.score / topModel.maxScore) * 100;
    confidence = Math.min(
      sig.confidence,
      Math.round(rawConfidence * (sig.confidence / 100))
    );

    if (hasC2PA) {
      verdict = "ai-confirmed";
      confidence = Math.max(confidence, 90);
    } else if (confidence >= 80) {
      verdict = "ai-confirmed";
    } else if (confidence >= 60) {
      verdict = "ai-probable";
    } else {
      verdict = "ai-possible";
    }

    detectedModel = sig.name;
    detectedTool = sig.company;
    signals = topModel.signals;

    // Add C2PA signal if present
    if (hasC2PA) {
      signals = [
        {
          level: "high",
          text: `C2PA content credential confirmed — cryptographically signed by ${c2pa.issuer ?? "verified issuer"}.`,
          source: "C2PA Manifest",
        },
        ...signals,
      ];
    }

    // Build alternatives from remaining models
    alternatives = ranked
      .slice(1, 4)
      .map((s) => {
        const altSig = MODEL_SIGNATURES.find((m) => m.id === s.modelId)!;
        return {
          name: altSig.name,
          tool: altSig.company,
          probability: Math.round((s.score / s.maxScore) * altSig.confidence * 0.15),
        };
      })
      .filter((a) => a.probability > 0);

    // Add human option at end
    alternatives.push({
      name: "Human-originated",
      tool: "Camera / NLE",
      probability: Math.max(1, Math.round(humanConfidence * 0.08)),
    });
  } else if (hScore > 0) {
    // Human indicators present
    verdict = "human";
    confidence = Math.min(95, humanConfidence);
    detectedModel = "No AI model detected";
    detectedTool = "Camera-originated";

    // Build human signals
    const humanSigs: DetectionSignal[] = [];
    for (const indicator of HUMAN_INDICATORS) {
      const val = metadata.raw[indicator.rawKey];
      if (val && indicator.pattern.test(val)) {
        humanSigs.push({
          level: "clear",
          text: `${indicator.rawKey} detected: ${val}`,
          source: indicator.rawKey,
          fieldKey: indicator.rawKey,
          fieldValue: val,
        });
      }
    }
    signals = humanSigs;

    alternatives = ranked.slice(0, 3).map((s) => {
      const altSig = MODEL_SIGNATURES.find((m) => m.id === s.modelId)!;
      return {
        name: altSig.name,
        tool: altSig.company,
        probability: Math.round((s.score / Math.max(s.maxScore, 1)) * 10),
      };
    });
  }

  // Add no-C2PA signal if AI detected but no manifest
  if (verdict.startsWith("ai") && !hasC2PA) {
    signals.push({
      level: "med",
      text: "No C2PA manifest present — attribution relies on mutable metadata tags only.",
      source: "C2PA Check",
    });
  }

  // Add human/negative signal if nothing found
  if (verdict === "unknown") {
    signals = [
      {
        level: "info",
        text: "No AI model signatures or camera EXIF data detected. Metadata may have been stripped.",
        source: "Global Scan",
      },
    ];
  }

  return {
    filename: originalFilename,
    fileSize: metadata.fileSize ?? "—",
    mimeType,
    verdict,
    confidence,
    detectedModel,
    detectedTool,
    c2pa,
    metadata,
    signals,
    alternatives,
    analyzedAt: new Date().toISOString(),
    processingMs: Date.now() - startMs,
  };
}
