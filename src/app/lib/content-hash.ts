import { createHash } from "crypto";
import { createReadStream } from "fs";

/** SHA-256 hex digest of file bytes (streaming, suitable for large videos). */
export function sha256File(filePath: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const hash = createHash("sha256");
    const stream = createReadStream(filePath);
    stream.on("error", reject);
    stream.on("data", (chunk: string | Buffer) => {
      hash.update(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    });
    stream.on("end", () => {
      resolve(hash.digest("hex"));
    });
  });
}
