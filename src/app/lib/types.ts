export interface VideoMetadata {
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

  raw: Record<string, string>;
}

export interface C2PAManifest {
  present: boolean;
  issuer?: string;
  claimGenerator?: string;
  signedAt?: string;
  actions?: string[];
  assertions?: any[];
}

export interface DetectionSignal {
  level: "high" | "med" | "low" | "clear" | "info";
  text: string;
  source: string;
  fieldKey?: string;
  fieldValue?: string;
}

export interface AlternativeModel {
  name: string;
  tool: string;
  probability: number;
}

export type Verdict = "ai-confirmed" | "ai-probable" | "ai-possible" | "human" | "unknown";

export interface ProvenanceReport {
  filename: string;
  fileSize: string;
  mimeType: string;
  verdict: Verdict;
  confidence: number;
  detectedModel: string;
  detectedTool: string;
  c2pa: C2PAManifest;
  metadata: VideoMetadata;
  signals: DetectionSignal[];
  alternatives: AlternativeModel[];
  analyzedAt: string;
  processingMs: number;
}

export interface AnalyzeResponse {
  success: boolean;
  report?: ProvenanceReport;
  error?: string;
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
