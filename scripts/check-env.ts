#!/usr/bin/env npx tsx
/** Verify ANTHROPIC_API_KEY loads from .env without printing the key. */
import { config as loadEnv } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
for (const f of [".env.local", ".env"]) {
  loadEnv({ path: resolve(root, f) });
}

const key = process.env.ANTHROPIC_API_KEY?.trim();
console.log(
  key
    ? `ANTHROPIC_API_KEY loaded (${key.length} chars)`
    : "ANTHROPIC_API_KEY not set — create .env at repo root from .env.example",
);
