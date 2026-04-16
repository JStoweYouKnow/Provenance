/**
 * PROVENANCE ENGINE
 *
 * Orchestrates metadata extraction, C2PA parsing, and model matching to
 * produce a ProvenanceReport for a given media file path.
 *
 * Architecture:
 *   extractMetadata()  → VideoMetadata (via exiftool)
 *   checkC2PA()        → C2PAManifest  (via c2pa-node)
 *   matchModels()      → scored model candidates
 *   buildReport()      → ProvenanceReport
 */

import type {
  ProvenanceReport,
  MediaMetadata,
  C2PAManifest,
  DetectionSignal,
  DetectedPrompt,
  AlternativeModel,
  Verdict,
  EvidenceSummary,
  ModelTag,
  ModelSignature,
  TechnicalProfile,
} from "./types";
import { MODEL_SIGNATURES, HUMAN_INDICATORS, SIGNATURE_DATABASE_VERSION } from "./model-signatures";
import { getRawValue, familyForRawKey } from "./metadata-keys";
import { computeEvidenceQuality } from "./evidence-quality";
import { applyCalibration, pickAiVerdict } from "./provenance-calibration";
import {
  buildFilesystemObservation,
  buildMetadataDateEntries,
  c2paSignedAtEntry,
} from "./provenance-timeline";
import { sha256File } from "./content-hash";
import { computeConsistencyWarnings } from "./provenance-consistency";

export { getRawValue } from "./metadata-keys";
export { computeEvidenceQuality } from "./evidence-quality";

const CREATIVE_TOOL_PATTERNS = [
  { name: "Adobe Photoshop", patterns: [/photoshop/i] },
  { name: "Adobe Premiere Pro", patterns: [/premiere/i] },
  { name: "Adobe After Effects", patterns: [/after effects/i] },
  { name: "Adobe Audition", patterns: [/audition/i] },
  { name: "Final Cut Pro", patterns: [/final cut|fcpx/i] },
  { name: "DaVinci Resolve", patterns: [/davinci|resolve/i] },
  { name: "Avid Media Composer", patterns: [/avid|media composer/i] },
  { name: "Adobe Lightroom", patterns: [/lightroom/i] },
  { name: "Adobe Bridge", patterns: [/adobe bridge/i] },
  { name: "CapCut", patterns: [/capcut/i] },
  { name: "InShot", patterns: [/inshot/i] },
  { name: "Canva", patterns: [/canva/i] },
  { name: "Instagram", patterns: [/instagram/i] },
  { name: "TikTok", patterns: [/tiktok/i] },
  { name: "Snapchat", patterns: [/snapchat/i] },
];

function detectEditingTools(raw: Record<string, string>, tags: any): string[] {
  const detected = new Set<string>();

  // 1. Scan specific high-confidence keys
  const keysToScan = [
    "CreatorTool",
    "XMP:CreatorTool",
    "Software",
    "EXIF:Software",
    "QuickTime:Software",
    "HandlerDescription",
    "Encoder",
    "XMP-xmp:CreatorTool",
  ];

  for (const key of keysToScan) {
    const val = getRawValue(raw, key);
    if (!val) continue;
    for (const tool of CREATIVE_TOOL_PATTERNS) {
      if (tool.patterns.some((p) => p.test(val))) {
        detected.add(tool.name);
      }
    }
  }

  // 2. Scan XMP History (if present as structure)
  if (tags.History && Array.isArray(tags.History)) {
    for (const entry of tags.History) {
      const agent = entry.SoftwareAgent || entry.softwareAgent;
      if (typeof agent === "string") {
        for (const tool of CREATIVE_TOOL_PATTERNS) {
          if (tool.patterns.some((p) => p.test(agent))) {
            detected.add(tool.name);
          }
        }
      }
    }
  }

  // 3. Fallback: Scan ALL raw values for tool names if set is empty (very broad)
  if (detected.size === 0) {
    const allValues = Object.values(raw).join(" ");
    for (const tool of CREATIVE_TOOL_PATTERNS) {
      if (tool.patterns.some((p) => p.test(allValues))) {
        detected.add(tool.name);
      }
    }
  }

  return [...detected];
}

function maxScoreForModel(modelSig: ModelSignature): number {
  const byKey = new Map<string, number>();
  for (const t of modelSig.tags) {
    const key = t.rawKey ?? t.field;
    byKey.set(key, Math.max(byKey.get(key) ?? 0, t.weight));
  }
  let sum = 0;
  for (const w of byKey.values()) sum += w;
  return sum;
}

// ─── Metadata Extraction ──────────────────────────────────────────────────────

export async function extractMetadata(filePath: string): Promise<MediaMetadata> {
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

    const audioChRaw = tags.AudioChannels;
    const audioChannels =
      typeof audioChRaw === "number" ? audioChRaw : undefined;
    const bitDepth = tags.BitDepth as number | string | undefined;

    const technical: TechnicalProfile = {
      majorBrand: get("MajorBrand"),
      compatibleBrands: get("CompatibleBrands"),
      compressorId: get("CompressorID") || get("VideoCodecID"),
      videoProfile: get("Profile") || get("VideoCodecProfile"),
      bitDepth: bitDepth != null ? String(bitDepth) : undefined,
      colorPrimaries: get("ColorPrimaries"),
      transferCharacteristics: get("TransferCharacteristics"),
      matrixCoefficients: get("MatrixCoefficients"),
      colorSpace: get("ColorSpace"),
      chromaSubsampling: get("ChromaSubsampling"),
      audioFormat: get("AudioFormat") || get("AudioCodec"),
      audioSampleRate: get("AudioSampleRate") || get("SampleRate"),
      audioChannels,
      fieldOrder: get("VideoFieldOrder") || get("FieldOrder"),
    };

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
      editingTools: detectEditingTools(raw, tags),

      technical,
      raw,
    };
  } finally {
    await exiftool.end();
  }
}

// ─── C2PA Parsing ─────────────────────────────────────────────────────────────

function summarizeAssertionData(data: unknown): string {
  if (data === null || data === undefined) return "";
  if (typeof data === "string") return data.length > 180 ? data.slice(0, 180) + "…" : data;
  if (typeof data === "number" || typeof data === "boolean") return String(data);
  try {
    const s = JSON.stringify(data);
    return s.length > 220 ? s.slice(0, 220) + "…" : s;
  } catch {
    return "[non-serializable]";
  }
}

export async function checkC2PA(filePath: string): Promise<C2PAManifest> {
  try {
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

    const validationStatus = (result.validation_status ?? []).map(
      (v: { code: string; explanation?: string | null }) => ({
        code: v.code,
        explanation: v.explanation ?? undefined,
      })
    );

    const assertionDetails =
      manifest.assertions?.map((a: { label: string; kind?: string; data: unknown }) => ({
        label: a.label,
        kind: a.kind != null ? String(a.kind) : undefined,
        summary: summarizeAssertionData(a.data),
      })) ?? [];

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
      validationStatus,
      assertionDetails,
    };
  } catch {
    return { present: false };
  }
}

// ─── Model Matching ───────────────────────────────────────────────────────────

interface ModelScore {
  modelId: string;
  score: number;
  maxScore: number;
  signals: DetectionSignal[];
  families: string[];
  strongestTagWeight: number;
}

function matchModel(
  modelSig: typeof MODEL_SIGNATURES[0],
  metadata: MediaMetadata,
  c2pa: C2PAManifest
): ModelScore {
  const rawWithC2PA: Record<string, string> = {
    ...metadata.raw,
  };
  if (c2pa.present && c2pa.issuer) {
    rawWithC2PA["C2PA:Issuer"] = c2pa.issuer;
  }

  const bestByKey = new Map<string, { weight: number; tag: ModelTag; value: string }>();

  for (const tag of modelSig.tags) {
    if (tag.field !== "raw" || !tag.rawKey) continue;

    const value = getRawValue(rawWithC2PA, tag.rawKey);
    if (!value) continue;

    const pattern =
      typeof tag.pattern === "string"
        ? new RegExp(tag.pattern, "i")
        : tag.pattern;

    if (!pattern.test(value)) continue;

    const key = tag.rawKey;
    const prev = bestByKey.get(key);
    if (!prev || tag.weight > prev.weight) {
      bestByKey.set(key, { weight: tag.weight, tag, value });
    }
  }

  let score = 0;
  const families = new Set<string>();
  for (const [, hit] of bestByKey) {
    score += hit.weight;
    if (hit.tag.rawKey) families.add(familyForRawKey(hit.tag.rawKey));
  }

  const signals: DetectionSignal[] = [];
  for (const [, hit] of bestByKey) {
    const tag = hit.tag;
    signals.push({
      level: tag.weight >= 9 ? "high" : tag.weight >= 5 ? "med" : "low",
      text: tag.description + ".",
      source: tag.rawKey ?? tag.field,
      fieldKey: tag.rawKey,
      fieldValue: hit.value,
      weight: tag.weight,
      signalFamily: tag.rawKey ? familyForRawKey(tag.rawKey) : undefined,
    });
  }

  const strongestTagWeight =
    bestByKey.size === 0 ? 0 : Math.max(...[...bestByKey.values()].map((h) => h.weight));

  return {
    modelId: modelSig.id,
    score,
    maxScore: maxScoreForModel(modelSig),
    signals,
    families: [...families],
    strongestTagWeight,
  };
}

function humanScore(metadata: MediaMetadata): number {
  let score = 0;
  for (const indicator of HUMAN_INDICATORS) {
    const val = getRawValue(metadata.raw, indicator.rawKey);
    if (!val) continue;
    if (indicator.pattern.test(val)) {
      score += indicator.weight;
    }
  }
  return score;
}

// ─── Prompt Extraction ───────────────────────────────────────────────────────

/**
 * Known metadata fields where AI tools embed the generation prompt,
 * ordered by confidence (most reliable first).
 */
const PROMPT_FIELDS: { key: string; confidence: DetectedPrompt["confidence"]; source: string }[] = [
  // C2PA digital source assertions often carry the exact prompt
  { key: "C2PA:Prompt", confidence: "high", source: "C2PA Assertion" },
  // Some tools write the prompt into UserComment
  { key: "UserComment", confidence: "high", source: "EXIF:UserComment" },
  { key: "EXIF:UserComment", confidence: "high", source: "EXIF:UserComment" },
  // XMP description is commonly used by Sora, Runway, Pika, etc.
  { key: "Description", confidence: "medium", source: "XMP:Description" },
  { key: "XMP:Description", confidence: "medium", source: "XMP:Description" },
  // ImageDescription is another common EXIF field for prompts
  { key: "ImageDescription", confidence: "medium", source: "EXIF:ImageDescription" },
  { key: "EXIF:ImageDescription", confidence: "medium", source: "EXIF:ImageDescription" },
  // ID3 comment (media containers)
  { key: "ID3:Comment", confidence: "medium", source: "ID3:Comment" },
  { key: "Comment", confidence: "low", source: "Container:Comment" },
  { key: "Container:Comment", confidence: "low", source: "Container:Comment" },
  // Subject/keywords may contain prompt fragments
  { key: "Subject", confidence: "low", source: "XMP:Subject" },
  { key: "XMP:Subject", confidence: "low", source: "XMP:Subject" },
  // IPTC caption / special instructions
  { key: "Caption-Abstract", confidence: "medium", source: "IPTC:Caption-Abstract" },
  { key: "IPTC:Caption-Abstract", confidence: "medium", source: "IPTC:Caption-Abstract" },
  { key: "SpecialInstructions", confidence: "low", source: "IPTC:SpecialInstructions" },
  { key: "IPTC:SpecialInstructions", confidence: "low", source: "IPTC:SpecialInstructions" },
  // Title field (some tools)
  { key: "Title", confidence: "low", source: "Container:Title" },
];

/**
 * Strings that are clearly not prompts — tool names, boilerplate, etc.
 */
const PROMPT_BLACKLIST = [
  /^synthetic[- ]?media$/i,
  /^ai[- ]?generated$/i,
  /^generated by/i,
  /^made with/i,
  /^https?:\/\//,
  /^\d+$/,
  /^unknown$/i,
  /^none$/i,
];

function looksLikePrompt(text: string): boolean {
  const trimmed = text.trim();
  // Too short to be a real prompt
  if (trimmed.length < 8) return false;
  // Blacklisted boilerplate
  if (PROMPT_BLACKLIST.some((re) => re.test(trimmed))) return false;
  return true;
}

function extractPrompt(
  metadata: MediaMetadata,
  c2pa: C2PAManifest,
  isAiDetected: boolean,
): DetectedPrompt | null {
  // 1. Check C2PA assertions for prompt data
  if (c2pa.present && Array.isArray(c2pa.assertions)) {
    for (const assertion of c2pa.assertions as Array<{ label?: string; data?: Record<string, unknown> }>) {
      // c2pa.actions assertions may contain a "digitalSourceType" with prompt
      const actions = assertion.data?.actions;
      if (Array.isArray(actions)) {
        for (const action of actions) {
          // Some tools store prompt in action parameters or softwareAgent description
          const prompt =
            action.parameters?.prompt ??
            action.parameters?.description ??
            action.description;
          if (typeof prompt === "string" && looksLikePrompt(prompt)) {
            return { text: prompt.trim(), source: "C2PA Assertion", confidence: "high" };
          }
        }
      }
      // CreativeWork assertions sometimes carry the prompt
      if (assertion.label?.includes("creative-work") || assertion.label?.includes("training-mining")) {
        const desc = assertion.data?.description ?? assertion.data?.prompt;
        if (typeof desc === "string" && looksLikePrompt(desc)) {
          return { text: desc.trim(), source: `C2PA (${assertion.label})`, confidence: "high" };
        }
      }
    }
  }

  // 2. Scan known metadata fields
  for (const field of PROMPT_FIELDS) {
    const value = getRawValue(metadata.raw, field.key);
    if (typeof value === "string" && looksLikePrompt(value)) {
      // Upgrade confidence if we already know this is AI-generated
      const confidence = isAiDetected && field.confidence === "low" ? "medium" : field.confidence;
      return { text: value.trim(), source: field.source, confidence };
    }
  }

  return null;
}

// ─── Human evidence families (for report summary) ────────────────────────────

function humanEvidenceFamilies(metadata: MediaMetadata): string[] {
  const f = new Set<string>();
  for (const indicator of HUMAN_INDICATORS) {
    const val = getRawValue(metadata.raw, indicator.rawKey);
    if (!val || !indicator.pattern.test(val)) continue;
    if (/gps|latitude|longitude/i.test(indicator.rawKey)) f.add("gps");
    else f.add("exif");
  }
  return [...f];
}

// ─── Report Builder ───────────────────────────────────────────────────────────

export async function buildReport(
  filePath: string,
  originalFilename: string,
  mimeType: string
): Promise<ProvenanceReport> {
  const startMs = Date.now();

  const [metadata, c2pa, filesystemObserved, contentSha256] = await Promise.all([
    extractMetadata(filePath),
    checkC2PA(filePath),
    buildFilesystemObservation(filePath),
    sha256File(filePath),
  ]);

  const c2paTime = c2paSignedAtEntry(c2pa);
  const metadataDates = [
    ...(c2paTime ? [c2paTime] : []),
    ...buildMetadataDateEntries(metadata),
  ];

  const consistencyWarnings = computeConsistencyWarnings(metadata);

  const evidenceQuality = computeEvidenceQuality(metadata, c2pa);

  const scores: ModelScore[] = MODEL_SIGNATURES.map((sig) =>
    matchModel(sig, metadata, c2pa)
  );

  const hScore = humanScore(metadata);

  const ranked = scores
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);

  const topModel = ranked[0];
  const humanMaxScore = HUMAN_INDICATORS.reduce((a, i) => a + i.weight, 0);

  let verdict: Verdict = "unknown";
  let confidence = 0;
  let detectedModel = "No AI model detected";
  let detectedTool = "Unknown";
  let signals: DetectionSignal[] = [];
  let alternatives: AlternativeModel[] = [];
  let evidenceSummary: EvidenceSummary = {
    families: [],
    familyCount: 0,
    strongestTagWeight: 0,
    c2paAnchored: c2pa.present && !!c2pa.issuer,
  };

  const hasC2PA = c2pa.present;
  const humanConfidence = Math.round((hScore / humanMaxScore) * 100);

  if (topModel && topModel.score > 0) {
    const sig = MODEL_SIGNATURES.find((s) => s.id === topModel.modelId)!;
    const rawConfidence = topModel.maxScore > 0 ? (topModel.score / topModel.maxScore) * 100 : 0;
    let baseConfidence = Math.min(
      sig.confidence,
      Math.round(rawConfidence * (sig.confidence / 100))
    );

    if (hasC2PA) {
      baseConfidence = Math.max(baseConfidence, 88);
    }

    const meaningfulFamilies = topModel.families.filter((f) => f !== "other");
    const familyCount = meaningfulFamilies.length;
    const c2paAnchored =
      c2pa.present && (!!c2pa.issuer || topModel.families.includes("c2pa"));

    const calibrated = applyCalibration({
      confidence: baseConfidence,
      evidenceQuality,
      hasC2PA,
      familyCount,
      strongestTagWeight: topModel.strongestTagWeight,
    });

    confidence = calibrated.confidence;
    verdict = pickAiVerdict({
      confidence,
      evidenceQuality,
      hasC2PA,
      c2paAnchored,
      familyCount,
      strongestTagWeight: topModel.strongestTagWeight,
    });

    detectedModel = sig.name;
    detectedTool = sig.company;
    signals = [...topModel.signals];

    evidenceSummary = {
      families: meaningfulFamilies,
      familyCount,
      strongestTagWeight: topModel.strongestTagWeight,
      c2paAnchored,
      calibrationNote: calibrated.calibrationNote,
    };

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

    if (calibrated.calibrationNote) {
      signals.push({
        level: "info",
        text: calibrated.calibrationNote,
        source: "Calibration",
      });
    }

    alternatives = ranked
      .slice(1, 4)
      .map((s) => {
        const altSig = MODEL_SIGNATURES.find((m) => m.id === s.modelId)!;
        return {
          name: altSig.name,
          tool: altSig.company,
          probability: Math.round((s.score / Math.max(s.maxScore, 1)) * altSig.confidence * 0.15),
        };
      })
      .filter((a) => a.probability > 0);

    alternatives.push({
      name: "Human-originated",
      tool: "Camera / NLE",
      probability: Math.max(1, Math.round(humanConfidence * 0.08)),
    });
  } else if (hScore > 0) {
    verdict = "human";
    confidence = Math.min(95, humanConfidence);
    detectedModel = "No AI model detected";
    detectedTool = "Camera-originated";

    const hf = humanEvidenceFamilies(metadata);
    evidenceSummary = {
      families: hf,
      familyCount: hf.length,
      strongestTagWeight: 0,
      c2paAnchored: c2pa.present && !!c2pa.issuer,
    };

    const humanSigs: DetectionSignal[] = [];
    for (const indicator of HUMAN_INDICATORS) {
      const val = getRawValue(metadata.raw, indicator.rawKey);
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
  } else {
    evidenceSummary = {
      families: [],
      familyCount: 0,
      strongestTagWeight: 0,
      c2paAnchored: c2pa.present && !!c2pa.issuer,
    };
  }

  const promptBoost =
    verdict === "ai-confirmed" ||
    verdict === "ai-probable" ||
    verdict === "ai-possible" ||
    verdict === "inconclusive";
  const detectedPrompt = extractPrompt(metadata, c2pa, promptBoost);

  if (detectedPrompt) {
    signals.push({
      level: detectedPrompt.confidence === "high" ? "high" : "med",
      text: `Generation prompt detected in ${detectedPrompt.source}.`,
      source: detectedPrompt.source,
      fieldKey: detectedPrompt.source,
      fieldValue:
        detectedPrompt.text.length > 120
          ? detectedPrompt.text.slice(0, 120) + "…"
          : detectedPrompt.text,
    });
  }
  
  // 3. Highlight mobile apps and editing tools
  if (metadata.editingTools && metadata.editingTools.length > 0) {
    for (const tool of metadata.editingTools) {
      signals.push({
        level: "info",
        text: `Video processed/edited with ${tool}.`,
        source: "Digital Processing",
      });
    }
  }

  if (
    (verdict === "ai-confirmed" ||
      verdict === "ai-probable" ||
      verdict === "ai-possible" ||
      verdict === "inconclusive") &&
    !hasC2PA
  ) {
    signals.push({
      level: "med",
      text: "No C2PA manifest present — attribution relies on mutable metadata tags only.",
      source: "C2PA Check",
    });
  }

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
    detectedPrompt,
    c2pa,
    metadata,
    signals,
    alternatives,
    analyzedAt: new Date().toISOString(),
    processingMs: Date.now() - startMs,
    signatureVersion: SIGNATURE_DATABASE_VERSION,
    evidenceQuality,
    evidenceSummary,
    filesystemObserved,
    metadataDates,
    contentSha256,
    consistencyWarnings,
  };
}
