import { describe, it, expect } from "vitest";
import { applyCalibration, pickAiVerdict } from "./provenance-calibration";

describe("applyCalibration", () => {
  it("caps confidence for stripped metadata without C2PA", () => {
    const { confidence, calibrationNote } = applyCalibration({
      confidence: 90,
      evidenceQuality: "stripped",
      hasC2PA: false,
      familyCount: 1,
      strongestTagWeight: 10,
    });
    expect(confidence).toBeLessThanOrEqual(52);
    expect(calibrationNote).toBeDefined();
  });

  it("does not cap when C2PA present", () => {
    const { confidence } = applyCalibration({
      confidence: 90,
      evidenceQuality: "stripped",
      hasC2PA: true,
      familyCount: 1,
      strongestTagWeight: 10,
    });
    expect(confidence).toBe(90);
  });
});

describe("pickAiVerdict", () => {
  it("returns ai-confirmed when C2PA anchored and confidence high", () => {
    expect(
      pickAiVerdict({
        confidence: 88,
        evidenceQuality: "typical",
        hasC2PA: true,
        c2paAnchored: true,
        familyCount: 1,
        strongestTagWeight: 10,
      })
    ).toBe("ai-confirmed");
  });

  it("returns inconclusive for weak sparse case", () => {
    expect(
      pickAiVerdict({
        confidence: 30,
        evidenceQuality: "stripped",
        hasC2PA: false,
        c2paAnchored: false,
        familyCount: 1,
        strongestTagWeight: 3,
      })
    ).toBe("inconclusive");
  });
});
