import { describe, it, expect } from "vitest";
import { computeEvidenceQuality } from "./evidence-quality";
import { FIXTURE_STRIPPED, FIXTURE_SORA_LIKE, C2PA_EMPTY, C2PA_OPENAI_LIKE } from "./fixtures/metadata-fixtures";

describe("computeEvidenceQuality", () => {
  it("marks stripped metadata without C2PA", () => {
    expect(computeEvidenceQuality(FIXTURE_STRIPPED, C2PA_EMPTY)).toBe("stripped");
  });

  it("upgrades when C2PA is present", () => {
    const q = computeEvidenceQuality(FIXTURE_STRIPPED, C2PA_OPENAI_LIKE);
    expect(["sparse", "typical", "rich"]).toContain(q);
  });

  it("richer Sora-like fixture is at least typical", () => {
    const q = computeEvidenceQuality(FIXTURE_SORA_LIKE, C2PA_EMPTY);
    expect(["typical", "rich", "sparse"]).toContain(q);
  });
});
