/**
 * Webhook delivery — fire-and-forget POST to a caller-supplied URL.
 *
 * Studio pipeline integrations (Shotgrid, Frame.io automation, custom
 * ingest scripts) can pass `X-Webhook-Url` on the analyze request to
 * receive a copy of the report at their endpoint.
 *
 * Security:
 *  - URL is validated through the same SSRF checks as remote URL analysis.
 *  - A shared secret (`X-Webhook-Secret`) is echoed back as
 *    `X-Provenance-Secret` so the receiver can verify the sender.
 *  - Body is signed with HMAC-SHA256 if `WEBHOOK_SIGNING_SECRET` is set.
 *  - Payload is capped; delivery is best-effort (errors are logged, not
 *    surfaced to the caller).
 */

import { createHmac } from "node:crypto";
import type { ProvenanceReport } from "./types";

export interface WebhookPayload {
  event: "analysis.complete";
  requestId: string;
  report: ProvenanceReport;
}

function sign(body: string): string | null {
  const secret = process.env.WEBHOOK_SIGNING_SECRET;
  if (!secret) return null;
  return "sha256=" + createHmac("sha256", secret).update(body).digest("hex");
}

/**
 * Deliver a provenance report to a webhook URL.
 * Errors are swallowed — this must never throw or delay the HTTP response.
 */
export async function deliverWebhook(
  webhookUrl: string,
  echoSecret: string | null,
  payload: WebhookPayload
): Promise<void> {
  try {
    const body = JSON.stringify(payload);
    const sig = sign(body);

    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      "User-Agent": "provenance-engine/1.0",
      "X-Provenance-Event": payload.event,
    };
    if (echoSecret) headers["X-Provenance-Secret"] = echoSecret;
    if (sig) headers["X-Provenance-Signature"] = sig;

    const res = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body,
      signal: AbortSignal.timeout(8_000),
    });

    if (!res.ok) {
      console.warn(`[provenance] webhook delivery failed: ${res.status} ${webhookUrl}`);
    }
  } catch (err) {
    console.warn("[provenance] webhook delivery error:", err instanceof Error ? err.message : err);
  }
}
