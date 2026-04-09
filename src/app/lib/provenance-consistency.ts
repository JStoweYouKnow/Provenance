import type { VideoMetadata, ConsistencyWarning } from "./types";
import { getRawValue } from "./metadata-keys";

/** Parse common exiftool date strings to ms, or null. */
function parseMetadataDate(s: string): number | null {
  const t = s.trim();
  const colon = t.match(/^(\d{4}):(\d{2}):(\d{2})([\sT].*)?$/);
  if (colon) {
    const rest = colon[4] ?? "";
    const isoish = `${colon[1]}-${colon[2]}-${colon[3]}${rest.replace(/^T?/, "T").replace(/\s+/, "")}`;
    const d = new Date(isoish);
    return Number.isNaN(d.getTime()) ? null : d.getTime();
  }
  const d = new Date(t);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
}

export function computeConsistencyWarnings(metadata: VideoMetadata): ConsistencyWarning[] {
  const out: ConsistencyWarning[] = [];

  const create = getRawValue(metadata.raw, "CreateDate");
  const modify = getRawValue(metadata.raw, "ModifyDate");
  if (create && modify) {
    const c = parseMetadataDate(create);
    const m = parseMetadataDate(modify);
    if (c !== null && m !== null && c > m + 60_000) {
      out.push({
        level: "warning",
        text: "CreateDate is later than ModifyDate — metadata may have been rewritten inconsistently or clocks differed.",
      });
    }
  }

  const mediaCreate = getRawValue(metadata.raw, "MediaCreateDate");
  const trackCreate = getRawValue(metadata.raw, "TrackCreateDate");
  if (mediaCreate && trackCreate) {
    const a = parseMetadataDate(mediaCreate);
    const b = parseMetadataDate(trackCreate);
    if (a !== null && b !== null && Math.abs(a - b) > 86_400_000) {
      out.push({
        level: "info",
        text: "MediaCreateDate and TrackCreateDate differ by more than one day — common after remux or tool-specific writes.",
      });
    }
  }

  const hasGps =
    !!(metadata.gpsLatitude && metadata.gpsLongitude) ||
    !!getRawValue(metadata.raw, "GPSLatitude") ||
    !!getRawValue(metadata.raw, "GPSLongitude");

  const synthetic =
    /synthetic|ai[- ]?generated/i.test(metadata.iptcCategory ?? "") ||
    /synthetic|ai[- ]?generated/i.test(getRawValue(metadata.raw, "IPTC:Category") ?? "");

  if (hasGps && synthetic) {
    out.push({
      level: "info",
      text: "GPS coordinates and synthetic-media labels both present — verify provenance; this combination can occur in unusual workflows.",
    });
  }

  const durMeta = metadata.durationSeconds;
  const durTag = getRawValue(metadata.raw, "Duration");
  if (durMeta && durTag) {
    const parsed = parseFloat(durTag.replace(/[^\d.]/g, ""));
    if (!Number.isNaN(parsed) && parsed > 0 && Math.abs(parsed - durMeta) > 0.5) {
      out.push({
        level: "info",
        text: "Duration in raw tags differs from the parsed duration field — container vs stream timing mismatch.",
      });
    }
  }

  return out;
}
