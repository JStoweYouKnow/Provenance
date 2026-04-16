/**
 * Returns a RFC-4122 v4 UUID.
 * Uses `crypto.randomUUID()` when available (all modern browsers and Node ≥ 14.17),
 * otherwise falls back to a Math.random() approximation for environments that lack it.
 */
export function randomUUID(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  // Fallback — not cryptographically strong but sufficient for UI IDs
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
  });
}
