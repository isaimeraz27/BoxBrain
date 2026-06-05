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

export function getSupabaseConfig(): SupabaseConfig | null {
  ensureEnvLoaded();
  const url = process.env.SUPABASE_URL?.trim();
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceRoleKey) return null;
  return { url, serviceRoleKey, enabled: true };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}
