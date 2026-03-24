import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["c2pa-node", "exiftool-vendored"],
};

export default nextConfig;
