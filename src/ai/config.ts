import { config as loadDotenv } from "dotenv";
import { resolve } from "node:path";

/** Default Claude Opus model for BoxBrain design-review reports. */
export const DEFAULT_ANTHROPIC_MODEL = "claude-opus-4-8";

let envLoaded = false;

/** Load `.env` from project root (cloud workspace or local). */
function ensureEnvLoaded(): void {
  if (envLoaded) return;
  loadDotenv({ path: resolve(process.cwd(), ".env") });
  envLoaded = true;
}

export type AnthropicConfig = {
  apiKey: string | undefined;
  model: string;
  maxTokens: number;
  enabled: boolean;
};

export function getAnthropicConfig(): AnthropicConfig {
  ensureEnvLoaded();
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  const maxTokensRaw = process.env.ANTHROPIC_MAX_TOKENS?.trim();
  const maxTokens = maxTokensRaw ? Number(maxTokensRaw) : 16384;

  return {
    apiKey,
    model: process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_ANTHROPIC_MODEL,
    maxTokens: Number.isFinite(maxTokens) && maxTokens > 0 ? maxTokens : 4096,
    enabled: Boolean(apiKey),
  };
}

export function isAnthropicConfigured(): boolean {
  return getAnthropicConfig().enabled;
}
