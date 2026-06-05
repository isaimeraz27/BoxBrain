import type { NextConfig } from "next";
import path from "node:path";
import { config as loadEnv } from "dotenv";

const repoRoot = path.resolve(__dirname, "../..");
// Monorepo: load secrets from repo root .env (gitignored) before Next boots
for (const envFile of [".env.local", ".env"]) {
  loadEnv({ path: path.join(repoRoot, envFile), override: true });
  loadEnv({ path: path.join(__dirname, envFile), override: true });
}

const nextConfig: NextConfig = {
  transpilePackages: ["@boxbrain/core", "@boxbrain/extract"],
  serverExternalPackages: ["cheerio", "@anthropic-ai/sdk"],
  webpack: (config) => {
    config.resolve.alias = {
      ...config.resolve.alias,
      boxbrain: path.resolve(__dirname, "../.."),
    };
    config.resolve.extensionAlias = {
      ".js": [".ts", ".tsx", ".js"],
      ".mjs": [".mts", ".mjs"],
    };
    return config;
  },
};

export default nextConfig;
