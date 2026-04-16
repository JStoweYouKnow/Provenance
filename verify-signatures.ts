
import { MODEL_SIGNATURES } from "./src/app/lib/model-signatures";
import { getRawValue } from "./src/app/lib/metadata-keys";

// Mocking the matchModel logic from provenance-engine.ts
// We use any for metadata here because we only care about technical/raw fields for matching
function matchModel(modelSig: any, raw: Record<string, string>) {
  const bestByKey = new Map<string, { weight: number; value: string }>();

  for (const tag of modelSig.tags) {
    if (tag.field !== "raw" || !tag.rawKey) continue;

    const value = getRawValue(raw, tag.rawKey);
    if (!value) continue;

    const pattern = typeof tag.pattern === "string" ? new RegExp(tag.pattern, "i") : tag.pattern;
    if (!pattern.test(value)) continue;

    const key = tag.rawKey;
    const prev = bestByKey.get(key);
    if (!prev || tag.weight > prev.weight) {
      bestByKey.set(key, { weight: tag.weight, value });
    }
  }

  let score = 0;
  for (const [, hit] of bestByKey) {
    score += hit.weight;
  }
  return score;
}

const testCases = [
  {
    name: "Luma (Explicit CreatorTool)",
    raw: { "XMP:CreatorTool": "Luma Dream Machine" },
    expectedId: "luma-dream"
  },
  {
    name: "Luma (Creator + Source)",
    raw: { "XMP:Creator": "Luma AI", "XMP:Source": "Luma AI" },
    expectedId: "luma-dream"
  },
  {
    name: "Runway Gen-3 (Explicit CreatorTool)",
    raw: { "XMP:CreatorTool": "Runway Gen-3 Alpha" },
    expectedId: "runway-gen3"
  },
  {
    name: "Runway Gen-3 (Source + Software)",
    raw: { "XMP:Source": "Runway ML", "QuickTime:Software": "runway/3.1" },
    expectedId: "runway-gen3"
  },
  {
    name: "Kling (Explicit CreatorTool)",
    raw: { "XMP:CreatorTool": "KlingAI" },
    expectedId: "kling"
  },
  {
    name: "Kling (Comment + Software)",
    raw: { "Container:Comment": "kling-video", "EXIF:Software": "KlingAI" },
    expectedId: "kling"
  },
  {
    name: "Google Veo 2 (Explicit CreatorTool)",
    raw: { "XMP:CreatorTool": "Google Veo" },
    expectedId: "google-veo"
  },
  {
    name: "Google Veo 2 (Source + Rights)",
    raw: { "XMP:Source": "Veo", "XMP:Rights": "Google LLC" },
    expectedId: "google-veo"
  }
];

console.log("=== Signature Verification Results ===\n");

testCases.forEach(testCase => {
  const scores = MODEL_SIGNATURES.map(sig => ({
    id: sig.id,
    name: sig.name,
    score: matchModel(sig, testCase.raw as any)
  })).sort((a, b) => b.score - a.score);

  const top = scores[0];
  const passed = top && top.id === testCase.expectedId && top.score > 0;

  console.log(`Test: ${testCase.name}`);
  if (passed) {
    console.log(`  ✅ PASSED: Detected as ${top.name} (Score: ${top.score})`);
  } else {
    console.log(`  ❌ FAILED: Detected as ${top?.name || "None"} (Score: ${top?.score || 0})`);
    console.log(`     Expected: ${testCase.expectedId}`);
  }
  console.log("");
});
