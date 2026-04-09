import { stat } from "fs/promises";
import type { VideoMetadata, FilesystemObservation, MetadataDateEntry, C2PAManifest } from "./types";
import { getRawValue } from "./metadata-keys";

const METADATA_DATE_KEYS: { key: string; label: string }[] = [
  { key: "CreateDate", label: "CreateDate (common)" },
  { key: "ModifyDate", label: "ModifyDate (common)" },
  { key: "DateTimeOriginal", label: "DateTimeOriginal" },
  { key: "MediaCreateDate", label: "MediaCreateDate" },
  { key: "TrackCreateDate", label: "TrackCreateDate" },
  { key: "XMP:CreateDate", label: "XMP CreateDate" },
  { key: "XMP:ModifyDate", label: "XMP ModifyDate" },
  { key: "XMP:MetadataDate", label: "XMP MetadataDate" },
  { key: "FileModifyDate", label: "FileModifyDate (exiftool)" },
  { key: "FileAccessDate", label: "FileAccessDate (exiftool)" },
  { key: "FileInodeChangeDate", label: "FileInodeChangeDate" },
  { key: "QuickTime:CreateDate", label: "QuickTime CreateDate" },
  { key: "QuickTime:ModifyDate", label: "QuickTime ModifyDate" },
];

export async function buildFilesystemObservation(filePath: string): Promise<FilesystemObservation> {
  const st = await stat(filePath);
  const birthMs = st.birthtimeMs;
  const hasBirth =
    typeof birthMs === "number" && Number.isFinite(birthMs) && birthMs > 0;

  return {
    modifiedAt: st.mtime.toISOString(),
    accessedAt: st.atime.toISOString(),
    birthtime: hasBirth ? st.birthtime.toISOString() : undefined,
  };
}

export function buildMetadataDateEntries(metadata: VideoMetadata): MetadataDateEntry[] {
  const seen = new Set<string>();
  const out: MetadataDateEntry[] = [];

  for (const { key, label } of METADATA_DATE_KEYS) {
    const value = getRawValue(metadata.raw, key);
    if (!value || !value.trim()) continue;
    const dedupe = `${key}\0${value}`;
    if (seen.has(dedupe)) continue;
    seen.add(dedupe);
    out.push({ label, exiftoolKey: key, value: value.trim() });
  }

  return out;
}

export function c2paSignedAtEntry(c2pa: C2PAManifest): MetadataDateEntry | null {
  if (!c2pa.present || !c2pa.signedAt) return null;
  return {
    label: "C2PA signature time",
    exiftoolKey: "C2PA:active_manifest.signature_info.time",
    value: c2pa.signedAt,
  };
}
