/**
 * Normalized metadata key lookup — case / colon variants so matching is stable
 * across exiftool versions and tag spellings.
 */

/** Read exiftool-style keys with case-insensitive and suffix fallbacks. */
export function getRawValue(raw: Record<string, string>, rawKey: string): string | undefined {
  const direct = raw[rawKey];
  if (direct != null && String(direct).length > 0) return String(direct);

  const flatWant = rawKey.toLowerCase().replace(/:/g, "");
  for (const [k, v] of Object.entries(raw)) {
    if (v == null || String(v).length === 0) continue;
    const flat = k.toLowerCase().replace(/:/g, "");
    if (flat === flatWant) return String(v);
  }

  if (!rawKey.includes(":")) {
    const tail = rawKey.toLowerCase();
    for (const [k, v] of Object.entries(raw)) {
      if (v == null || String(v).length === 0) continue;
      const parts = k.split(":");
      const last = parts[parts.length - 1]?.toLowerCase();
      if (last === tail) return String(v);
    }
  }
  return undefined;
}

export function familyForRawKey(rawKey: string): string {
  const k = rawKey.toLowerCase();
  if (k.startsWith("c2pa")) return "c2pa";
  if (k.startsWith("xmp:") || k.endsWith(":creatortool") || k === "creatortool") return "xmp";
  if (k.startsWith("exif:") || k.startsWith("gps") || k.includes("latitude") || k.includes("longitude"))
    return "exif";
  if (k.startsWith("iptc:")) return "iptc";
  if (
    k.startsWith("quicktime") ||
    k.startsWith("container:") ||
    k.startsWith("id3:") ||
    k.includes("handlerdescription") ||
    k.includes("encoder")
  )
    return "container";
  return "other";
}
