import type { Verdict, EvidenceQuality } from "./types";

export function applyCalibration(args: {
  confidence: number;
  evidenceQuality: EvidenceQuality;
  hasC2PA: boolean;
  familyCount: number;
  strongestTagWeight: number;
}): { confidence: number; calibrationNote?: string } {
  let c = args.confidence;
  const notes: string[] = [];

  if (!args.hasC2PA) {
    if (args.evidenceQuality === "stripped") {
      const cap = 52;
      if (c > cap) {
        notes.push(`Confidence capped at ${cap}% — metadata looks stripped or re-encoded.`);
        c = cap;
      }
    } else if (args.evidenceQuality === "sparse") {
      const cap = 68;
      if (c > cap) {
        notes.push(`Confidence capped at ${cap}% — sparse metadata.`);
        c = cap;
      }
    }
  }

  if (!args.hasC2PA && args.familyCount < 2 && args.strongestTagWeight < 9) {
    const cap = 74;
    if (c > cap) {
      notes.push(`Confidence capped at ${cap}% — only one independent signal family matched.`);
      c = cap;
    }
  }

  return { confidence: c, calibrationNote: notes.length ? notes.join(" ") : undefined };
}

export function pickAiVerdict(args: {
  confidence: number;
  evidenceQuality: EvidenceQuality;
  hasC2PA: boolean;
  c2paAnchored: boolean;
  familyCount: number;
  strongestTagWeight: number;
}): Verdict {
  const { confidence: conf, evidenceQuality, hasC2PA, c2paAnchored, familyCount, strongestTagWeight } =
    args;
  const multiFamily = familyCount >= 2;

  if (hasC2PA && c2paAnchored && conf >= 68) return "ai-confirmed";
  if (conf >= 82 && (multiFamily || strongestTagWeight >= 10)) return "ai-confirmed";
  if (conf >= 74 && (multiFamily || strongestTagWeight >= 9)) return "ai-confirmed";

  if (conf >= 58) return "ai-probable";
  if (conf >= 38) return "ai-possible";

  if (conf < 38 && (evidenceQuality === "stripped" || evidenceQuality === "sparse") && !hasC2PA) {
    return "inconclusive";
  }
  if (conf < 32) return "inconclusive";
  return "ai-possible";
}
