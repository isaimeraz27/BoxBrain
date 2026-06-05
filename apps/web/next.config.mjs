import path from "node:path";
import { fileURLToPath } from "node:url";
import { config as loadEnv } from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, "../..");

for (const envFile of [".env.local", ".env"]) {
  loadEnv({ path: path.join(repoRoot, envFile), override: true });
  loadEnv({ path: path.join(__dirname, envFile), override: true });
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ["@boxbrain/core", "@boxbrain/extract"],
  serverExternalPackages: ["cheerio", "@anthropic-ai/sdk"],
  // Monorepo: include packages/core, packages/extract, and src/ in server traces.
  outputFileTracingRoot: repoRoot,
  experimental: {
    externalDir: true,
  },
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      boxbrain: repoRoot,
    };
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
    };
    return config;
  },
};

export default nextConfig;
