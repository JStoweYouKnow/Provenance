import path from "path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(process.cwd());
const tailwindcssPkg = path.join(projectRoot, "node_modules", "tailwindcss");

const nextConfig: NextConfig = {
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), interest-cohort=()",
          },
        ],
      },
    ];
  },
  /**
   * Pin workspace root so Turbopack does not pick a parent folder when multiple lockfiles exist.
   * Resolve tailwindcss to an absolute path so CSS `@import "tailwindcss"` still resolves when
   * the resolver context incorrectly sits under a parent directory (e.g. /Users/v/Downloads).
   */
  turbopack: {
    root: projectRoot,
    resolveAlias: {
      tailwindcss: tailwindcssPkg,
    },
  },
  webpack: (config) => {
    config.resolve = config.resolve ?? {};
    config.resolve.alias = {
      ...config.resolve.alias,
      tailwindcss: tailwindcssPkg,
    };
    return config;
  },
  serverExternalPackages: ["c2pa-node", "exiftool-vendored"],
};

export default nextConfig;
