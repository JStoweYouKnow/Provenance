import type { VideoMetadata, C2PAManifest, EvidenceQuality } from "./types";
import { getRawValue } from "./metadata-keys";

const BORING_KEY_FRAGMENTS = /^(file|sourcefile|directory|exiftoolversion|mimetype)$/i;

/** Classify how much usable metadata survived (re-encode / upload often = stripped). */
export function computeEvidenceQuality(metadata: VideoMetadata, c2pa: C2PAManifest): EvidenceQuality {
  const raw = metadata.raw;
  let interesting = 0;
  for (const k of Object.keys(raw)) {
    const base = k.split(/[:/]/).pop() ?? k;
    if (BORING_KEY_FRAGMENTS.test(base)) continue;
    interesting++;
  }

  const hasProducer =
    !!(metadata.xmpCreatorTool || metadata.exifSoftware || metadata.qtSoftware) ||
    !!getRawValue(raw, "CreatorTool") ||
    !!getRawValue(raw, "Software");

  const hasEncoder =
    !!(metadata.containerEncoder || metadata.containerComment) ||
    !!getRawValue(raw, "Encoder") ||
    !!getRawValue(raw, "HandlerDescription");

  if (c2pa.present) {
    if (interesting < 10 && !hasProducer) return "sparse";
    if (interesting < 22) return "typical";
    return "rich";
  }

  if (interesting < 9 || (!hasProducer && !hasEncoder && interesting < 18)) return "stripped";
  if (interesting < 18 || !hasProducer) return "sparse";
  if (interesting < 36) return "typical";
  return "rich";
}
