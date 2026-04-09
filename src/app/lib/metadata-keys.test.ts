import { describe, it, expect } from "vitest";
import { getRawValue, familyForRawKey } from "./metadata-keys";

describe("getRawValue", () => {
  it("matches exact keys", () => {
    expect(getRawValue({ "XMP:CreatorTool": "Sora" }, "XMP:CreatorTool")).toBe("Sora");
  });

  it("matches case-insensitive keys", () => {
    expect(getRawValue({ "xmp:CreatorTool": "Runway" }, "XMP:CreatorTool")).toBe("Runway");
  });

  it("matches when colon-stripped keys are equal", () => {
    expect(getRawValue({ "XMP:Software": "Runway" }, "xmp:software")).toBe("Runway");
  });

  it("matches suffix when rawKey has no colon", () => {
    expect(getRawValue({ "EXIF:Software": "sora/1.0" }, "Software")).toBe("sora/1.0");
  });
});

describe("familyForRawKey", () => {
  it("classifies tag families", () => {
    expect(familyForRawKey("C2PA:Issuer")).toBe("c2pa");
    expect(familyForRawKey("XMP:CreatorTool")).toBe("xmp");
    expect(familyForRawKey("IPTC:Category")).toBe("iptc");
    expect(familyForRawKey("QuickTime:Software")).toBe("container");
  });
});
