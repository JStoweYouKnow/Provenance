import { describe, expect, it } from "vitest";
import { isBlockedIPv4, isBlockedIPv6 } from "./url-safety";

describe("url-safety IP blocking", () => {
  it("blocks loopback and private IPv4", () => {
    expect(isBlockedIPv4("127.0.0.1")).toBe(true);
    expect(isBlockedIPv4("10.0.0.1")).toBe(true);
    expect(isBlockedIPv4("172.16.0.1")).toBe(true);
    expect(isBlockedIPv4("192.168.1.1")).toBe(true);
    expect(isBlockedIPv4("169.254.169.254")).toBe(true);
    expect(isBlockedIPv4("100.64.0.1")).toBe(true);
  });

  it("allows public IPv4", () => {
    expect(isBlockedIPv4("8.8.8.8")).toBe(false);
    expect(isBlockedIPv4("1.1.1.1")).toBe(false);
  });

  it("blocks IPv6 loopback and ULA", () => {
    expect(isBlockedIPv6("::1")).toBe(true);
    expect(isBlockedIPv6("fe80::1")).toBe(true);
    expect(isBlockedIPv6("fd00::1")).toBe(true);
  });
});
