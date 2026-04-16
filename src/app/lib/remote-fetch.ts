/**
 * Bounded HTTP(S) download with manual redirect handling and SSRF re-checks per hop.
 */

import { open } from "fs/promises";
import { UrlSafetyError, validateRemoteHttpUrl } from "./url-safety";

const USER_AGENT = "Provenance/1.0 (automated media analysis)";

export type DownloadResult = {
  contentType: string;
  bytesWritten: number;
};

export async function downloadHttpUrlToFile(
  urlString: string,
  destPath: string,
  options: {
    maxBytes: number;
    fetchTimeoutMs: number;
    maxRedirects?: number;
  }
): Promise<DownloadResult> {
  const maxRedirects = options.maxRedirects ?? 5;
  let current = await validateRemoteHttpUrl(urlString, options.maxBytes);
  let redirects = 0;

  while (true) {
    const response = await fetch(current.href, {
      method: "GET",
      redirect: "manual",
      signal: AbortSignal.timeout(options.fetchTimeoutMs),
      headers: {
        Accept: "video/*,image/*,application/octet-stream,*/*",
        "User-Agent": USER_AGENT,
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const loc = response.headers.get("location");
      if (!loc) {
        throw new UrlSafetyError("Redirect response missing Location header.");
      }
      if (redirects >= maxRedirects) {
        throw new UrlSafetyError("Too many redirects.");
      }
      const nextUrl = new URL(loc, current);
      current = await validateRemoteHttpUrl(nextUrl.href, options.maxBytes);
      redirects += 1;
      continue;
    }

    if (!response.ok) {
      throw new UrlSafetyError(`Remote server returned HTTP ${response.status}.`);
    }

    const cl = response.headers.get("content-length");
    if (cl) {
      const n = parseInt(cl, 10);
      if (Number.isFinite(n) && n > options.maxBytes) {
        throw new UrlSafetyError("Remote file exceeds maximum allowed size.");
      }
    }

    const rawType = response.headers.get("content-type");
    const contentType = rawType?.split(";")[0]?.trim() ?? "application/octet-stream";

    const body = response.body;
    if (!body) {
      throw new UrlSafetyError("Empty response body.");
    }

    const reader = body.getReader();
    const fh = await open(destPath, "w");
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value?.byteLength) continue;
        total += value.byteLength;
        if (total > options.maxBytes) {
          throw new UrlSafetyError("Download exceeded maximum allowed size.");
        }
        await fh.write(Buffer.from(value));
      }
    } finally {
      reader.releaseLock();
      await fh.close();
    }

    return { contentType, bytesWritten: total };
  }
}
