/** Promoted technical / encoding fields (exiftool). */
export interface TechnicalProfile {
  majorBrand?: string;
  compatibleBrands?: string;
  compressorId?: string;
  videoProfile?: string;
  bitDepth?: string;
  colorPrimaries?: string;
  transferCharacteristics?: string;
  matrixCoefficients?: string;
  colorSpace?: string;
  chromaSubsampling?: string;
  audioFormat?: string;
  audioSampleRate?: string;
  audioChannels?: number;
  fieldOrder?: string;
}

export interface MediaMetadata {
  container?: string;
  codec?: string;
  audioCodec?: string;
  resolution?: string;
  width?: number;
  height?: number;
  duration?: string;
  durationSeconds?: number;
  fps?: string;
  bitrate?: string;
  fileSize?: string;
  fileSizeBytes?: number;
  createdAt?: string;
  modifiedAt?: string;
  /** Encoding / container detail for the report UI */
  technical?: TechnicalProfile;

  xmpCreatorTool?: string;
  xmpSource?: string;
  xmpDescription?: string;
  xmpRights?: string;
  xmpSubject?: string;

  exifSoftware?: string;
  exifMake?: string;
  exifModel?: string;
  gpsLatitude?: string;
  gpsLongitude?: string;

  iptcCategory?: string;
  iptcSpecialInstructions?: string;
  iptcCredit?: string;

  qtSoftware?: string;
  containerTitle?: string;
  containerComment?: string;
  containerEncoder?: string;

  editingTools?: string[];
  raw: Record<string, string>;
}

/** Alias for historical imports; prefer `MediaMetadata`. */
export type VideoMetadata = MediaMetadata;

export interface C2PAValidationEntry {
  code: string;
  explanation?: string;
}

export interface C2PAAssertionDetail {
  label: string;
  kind?: string;
  /** Short JSON/text preview of assertion payload */
  summary?: string;
}

export interface C2PAManifest {
  present: boolean;
  issuer?: string;
  claimGenerator?: string;
  signedAt?: string;
  actions?: string[];
  /** Raw assertions (used for prompt extraction); omit in API if size is a concern */
  assertions?: unknown[];
  /** Validation entries from the manifest store reader */
  validationStatus?: C2PAValidationEntry[];
  /** Human-readable assertion list for the UI */
  assertionDetails?: C2PAAssertionDetail[];
}

export interface DetectionSignal {
  level: "high" | "med" | "low" | "clear" | "info";
  text: string;
  source: string;
  fieldKey?: string;
  fieldValue?: string;
  /** Model-matcher tag weight (1–10), when applicable */
  weight?: number;
  /** Signal family (xmp, c2pa, …) for model matches */
  signalFamily?: string;
}

export interface AlternativeModel {
  name: string;
  tool: string;
  probability: number;
}

export type Verdict =
  | "ai-confirmed"
  | "ai-probable"
  | "ai-possible"
  | "human"
  | "unknown"
  /** Mutable metadata only, stripped container, or conflicting weak signals — abstain from strong claims */
  | "inconclusive";

/** How much usable metadata survived (re-encode / social re-upload often looks "stripped") */
export type EvidenceQuality = "rich" | "typical" | "sparse" | "stripped";

/** Layered evidence for consistent, explainable verdicts */
export interface EvidenceSummary {
  /** Distinct signal families contributing to the top model (e.g. xmp, c2pa, exif) */
  families: string[];
  /** Number of independent families (not counting `other`) */
  familyCount: number;
  /** Highest single tag weight that matched for the winning model */
  strongestTagWeight: number;
  /** True when C2PA is present and used as cryptographic anchor */
  c2paAnchored: boolean;
  /** Human-readable note shown when verdict was downgraded */
  calibrationNote?: string;
}

/** Observed times for the temp file on the server at analysis (upload / download). */
export interface FilesystemObservation {
  /** Last content modification time (`mtime`) */
  modifiedAt: string;
  /** Last access time (`atime`) */
  accessedAt: string;
  /** File creation / birth time when the OS exposes it (often macOS / Windows) */
  birthtime?: string;
}

/** One embedded metadata date from exiftool (not a full edit history). */
export interface MetadataDateEntry {
  label: string;
  exiftoolKey: string;
  /** Raw value as read from the file (often exiftool-normalized date string) */
  value: string;
}

export interface ConsistencyWarning {
  level: "warning" | "info";
  text: string;
}

export interface DetectedPrompt {
  text: string;
  source: string;
  confidence: "high" | "medium" | "low";
}

export interface ProvenanceReport {
  filename: string;
  fileSize: string;
  mimeType: string;
  /** Studio production / job name supplied by the caller at analysis time. */
  projectName?: string;
  verdict: Verdict;
  confidence: number;
  detectedModel: string;
  detectedTool: string;
  detectedPrompt: DetectedPrompt | null;
  c2pa: C2PAManifest;
  metadata: MediaMetadata;
  signals: DetectionSignal[];
  alternatives: AlternativeModel[];
  analyzedAt: string;
  processingMs: number;
  /** Version of `MODEL_SIGNATURES` rules used for this report */
  signatureVersion: string;
  evidenceQuality: EvidenceQuality;
  evidenceSummary: EvidenceSummary;
  /** Server-side stat of the analyzed file (this copy after upload or URL fetch). */
  filesystemObserved: FilesystemObservation;
  /** Key date/time tags extracted from container and metadata. */
  metadataDates: MetadataDateEntry[];
  /** SHA-256 of file bytes (this analyzed copy). */
  contentSha256: string;
  /** Heuristic metadata consistency checks (not cryptographic proof). */
  consistencyWarnings: ConsistencyWarning[];
}

export interface AnalyzeResponse {
  success: boolean;
  report?: ProvenanceReport;
  error?: string;
  /** Present on error responses in non-production builds for support correlation. */
  requestId?: string;
}

export interface ModelTag {
  field: string;
  rawKey?: string;
  pattern: RegExp | string;
  weight: number;
  description: string;
}

export interface ModelSignature {
  id: string;
  name: string;
  shortName: string;
  company: string;
  confidence: number;
  tags: ModelTag[];
}
