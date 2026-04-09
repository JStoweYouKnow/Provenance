/**
 * Golden metadata fixtures for tests and manual regression checks.
 * Bump SIGNATURE_DATABASE_VERSION when changing scoring rules that affect these expectations.
 */

import type { C2PAManifest, VideoMetadata } from "../types";

/** Re-encoded / social clip: few tags, no producer — expect stripped / low trust. */
export const FIXTURE_STRIPPED: VideoMetadata = {
  raw: {
    FileType: "MP4",
    FileSize: "2048000",
    MIMEType: "video/mp4",
    ImageWidth: "1280",
    ImageHeight: "720",
    Duration: "12.5",
  },
};

/** Sora-like XMP + IPTC — multiple families when matched against openai-sora. */
export const FIXTURE_SORA_LIKE: VideoMetadata = {
  xmpCreatorTool: "OpenAI Sora",
  iptcCategory: "Synthetic Media",
  raw: {
    "XMP:CreatorTool": "OpenAI Sora",
    "IPTC:Category": "Synthetic Media",
    "XMP:Source": "ai-generated",
    FileType: "MP4",
    FileSize: "5000000",
    Duration: "8",
    ImageWidth: "1920",
    ImageHeight: "1080",
    Description: "A short test clip",
  },
};

/** Camera + GPS — human-originated path. */
export const FIXTURE_HUMAN_CAMERA: VideoMetadata = {
  exifMake: "Canon",
  exifModel: "EOS R5",
  gpsLatitude: "37.77 N",
  gpsLongitude: "122.42 W",
  raw: {
    Make: "Canon",
    Model: "EOS R5",
    GPSLatitude: "37.77 N",
    GPSLongitude: "122.42 W",
    FileType: "MP4",
    FileSize: "12000000",
    Duration: "30",
  },
};

export const C2PA_EMPTY: C2PAManifest = { present: false };

export const C2PA_OPENAI_LIKE: C2PAManifest = {
  present: true,
  issuer: "OpenAI, Inc.",
  claimGenerator: "c2pa-rs",
  signedAt: "2026-01-01T00:00:00Z",
};
