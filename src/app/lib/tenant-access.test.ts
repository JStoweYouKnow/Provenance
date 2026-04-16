import { describe, expect, it, afterEach } from "vitest";
import { validateOrganization } from "./tenant-access";

describe("validateOrganization", () => {
  const prev = process.env.ALLOWED_ORG_IDS;

  afterEach(() => {
    if (prev === undefined) delete process.env.ALLOWED_ORG_IDS;
    else process.env.ALLOWED_ORG_IDS = prev;
  });

  it("allows any org when allowlist unset", () => {
    delete process.env.ALLOWED_ORG_IDS;
    expect(validateOrganization("x", "y").ok).toBe(true);
  });

  it("rejects when allowlist set but org missing", () => {
    process.env.ALLOWED_ORG_IDS = "studio-a,studio-b";
    const r = validateOrganization(undefined, undefined);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.status).toBe(403);
  });

  it("allows when header org matches allowlist", () => {
    process.env.ALLOWED_ORG_IDS = "studio-a,studio-b";
    expect(validateOrganization(undefined, "studio-a").ok).toBe(true);
  });

  it("rejects when org not in allowlist", () => {
    process.env.ALLOWED_ORG_IDS = "studio-a";
    expect(validateOrganization(undefined, "other").ok).toBe(false);
  });
});
