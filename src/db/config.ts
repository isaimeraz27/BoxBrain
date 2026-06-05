import { config as loadDotenv } from "dotenv";
import { resolve } from "node:path";

let envLoaded = false;

function ensureEnvLoaded(): void {
  if (envLoaded) return;
  loadDotenv({ path: resolve(process.cwd(), ".env") });
  envLoaded = true;
}

export type SupabaseConfig = {
  url: string;
  serviceRoleKey: string;
  enabled: boolean;
};

function readServerKey(): string | undefined {
  // Legacy JWT key name, or Supabase's newer secret key (sk_ / sb_secret_...)
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SECRET_KEY?.trim()
  );
}

export function getSupabaseConfig(): SupabaseConfig | null {
  ensureEnvLoaded();
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = readServerKey();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey, enabled: true };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
