import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
loadEnv({ path: path.join(__dirname, "../../.env"), override: true });

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@boxbrain/core", "@boxbrain/extract"],
  experimental: {
    externalDir: true,
    // Required for Vercel: trace imports from repo root (src/, packages/core).
    outputFileTracingRoot: path.join(__dirname, "../.."),
  },
  webpack: (config) => {
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
    };
    return config;
  },
};

export default nextConfig;
