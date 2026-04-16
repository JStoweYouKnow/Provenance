import { describe, expect, it } from "vitest";
import { checkRateLimit } from "./rate-limit";

describe("checkRateLimit", () => {
  it("allows requests under the cap", () => {
    const ip = `rl-a-${Math.random().toString(36).slice(2)}`;
    const w = 60_000;
    const max = 3;
    expect(checkRateLimit(ip, w, max).allowed).toBe(true);
    expect(checkRateLimit(ip, w, max).allowed).toBe(true);
    expect(checkRateLimit(ip, w, max).allowed).toBe(true);
  });

  it("blocks after the cap within the window", () => {
    const ip = `rl-b-${Math.random().toString(36).slice(2)}`;
    const w = 60_000;
    const max = 2;
    expect(checkRateLimit(ip, w, max).allowed).toBe(true);
    expect(checkRateLimit(ip, w, max).allowed).toBe(true);
    expect(checkRateLimit(ip, w, max).allowed).toBe(false);
  });
});
