/**
 * SSRF and unsafe URL blocking for server-side remote fetches.
 * Studio / production deployments must not allow arbitrary internal network access via URL analysis.
 */

import dns from "node:dns/promises";
import net from "node:net";

const BLOCKED_HOSTNAMES = new Set(
  [
    "localhost",
    "metadata.google.internal",
    "metadata",
    "metadata.azure.com",
    "169.254.169.254",
  ].map((h) => h.toLowerCase())
);

/** Hostnames that should never be resolved for remote media fetch. */
function isHostnameBlocked(hostname: string): boolean {
  const h = hostname.toLowerCase();
  if (BLOCKED_HOSTNAMES.has(h)) return true;
  if (h.endsWith(".localhost")) return true;
  if (h.endsWith(".local")) return true;
  if (h.endsWith(".internal")) return true;
  return false;
}

function ipv4ToUint32(ip: string): number {
  const parts = ip.split(".").map((p) => parseInt(p, 10));
  if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) {
    throw new Error("invalid IPv4");
  }
  return ((parts[0]! * 256 + parts[1]!) * 256 + parts[2]!) * 256 + parts[3]!;
}

/** True if IPv4 is private, loopback, link-local, CGNAT, multicast, or reserved. */
export function isBlockedIPv4(ip: string): boolean {
  let n: number;
  try {
    n = ipv4ToUint32(ip);
  } catch {
    return true;
  }
  const first = n >>> 24;
  const second = (n >>> 16) & 0xff;

  if (first === 0 || first === 127) return true; // current/reserved, loopback
  if (first === 10) return true; // 10.0.0.0/8
  if (first === 172 && second >= 16 && second <= 31) return true; // 172.16.0.0/12
  if (first === 192 && second === 168) return true; // 192.168.0.0/16
  if (first === 169 && second === 254) return true; // 169.254.0.0/16 link-local + cloud metadata
  if (first === 100 && second >= 64 && second <= 127) return true; // CGNAT 100.64.0.0/10
  if (first >= 224) return true; // multicast + reserved
  return false;
}

/** Conservative IPv6 blocklist (loopback, ULA, link-local, multicast, IPv4-mapped private). */
export function isBlockedIPv6(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower === "::1") return true;
  if (lower.startsWith("fe80:")) return true;
  if (lower.startsWith("fc") || lower.startsWith("fd")) return true;
  if (lower.startsWith("ff")) return true;
  if (lower.startsWith("::ffff:")) {
    const tail = lower.slice(7);
    const ipv4 = tail.includes("%") ? tail.split("%")[0]! : tail;
    if (net.isIPv4(ipv4)) return isBlockedIPv4(ipv4);
  }
  return false;
}

export function isBlockedIp(ip: string): boolean {
  if (net.isIPv4(ip)) return isBlockedIPv4(ip);
  if (net.isIPv6(ip)) return isBlockedIPv6(ip);
  return true;
}

/**
 * Resolve hostname and ensure no resolved address is blocked.
 * Mitigates basic DNS-based SSRF; TOCTOU with fetch remains a known limitation without a fixed proxy.
 */
export async function assertHostnameResolvesToSafeAddresses(hostname: string): Promise<void> {
  if (isHostnameBlocked(hostname)) {
    throw new UrlSafetyError("URL hostname is not allowed.");
  }

  if (net.isIPv4(hostname)) {
    if (isBlockedIPv4(hostname)) throw new UrlSafetyError("URL points to a disallowed network address.");
    return;
  }
  if (net.isIPv6(hostname)) {
    if (isBlockedIPv6(hostname)) throw new UrlSafetyError("URL points to a disallowed network address.");
    return;
  }

  const v4 = await dns.resolve4(hostname).catch(() => [] as string[]);
  const v6 = await dns.resolve6(hostname).catch(() => [] as string[]);

  if (v4.length === 0 && v6.length === 0) {
    throw new UrlSafetyError("Could not resolve URL hostname.");
  }

  for (const ip of v4) {
    if (isBlockedIPv4(ip)) throw new UrlSafetyError("URL resolves to a disallowed network address.");
  }
  for (const ip of v6) {
    if (isBlockedIPv6(ip)) throw new UrlSafetyError("URL resolves to a disallowed network address.");
  }
}

export class UrlSafetyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UrlSafetyError";
  }
}

const MAX_URL_BYTES_DEFAULT = 500 * 1024 * 1024;

/** Validate URL object (http/https only) and hostname safety before any network I/O. */
export async function validateRemoteHttpUrl(urlString: string, maxBytes: number = MAX_URL_BYTES_DEFAULT): Promise<URL> {
  let u: URL;
  try {
    u = new URL(urlString);
  } catch {
    throw new UrlSafetyError("Invalid URL.");
  }

  if (u.protocol !== "http:" && u.protocol !== "https:") {
    throw new UrlSafetyError("Only HTTP and HTTPS URLs are supported.");
  }

  if (u.username || u.password) {
    throw new UrlSafetyError("URLs with embedded credentials are not allowed.");
  }

  if (!u.hostname) {
    throw new UrlSafetyError("Invalid URL hostname.");
  }

  await assertHostnameResolvesToSafeAddresses(u.hostname);

  // Basic sanity: avoid absurd Content-Length via later checks; cap path length
  if (urlString.length > 8192) {
    throw new UrlSafetyError("URL is too long.");
  }

  if (maxBytes < 1) {
    throw new UrlSafetyError("Invalid size limit.");
  }

  return u;
}
