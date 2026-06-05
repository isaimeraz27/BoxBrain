import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config.js";

export type Database = {
  public: {
    Tables: {
      projects: {
        Row: ProjectRow;
        Insert: ProjectInsert;
        Update: ProjectUpdate;
        Relationships: [];
      };
      analysis_snapshots: {
        Row: AnalysisSnapshotRow;
        Insert: AnalysisSnapshotInsert;
        Update: Partial<AnalysisSnapshotInsert>;
        Relationships: [];
      };
      ai_reports: {
        Row: AIReportRow;
        Insert: AIReportInsert;
        Update: Partial<AIReportInsert>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
  };
};

export type ProjectRow = {
  id: string;
  user_id: string | null;
  name: string;
  payload: unknown;
  component_links: unknown | null;
  created_at: string;
  updated_at: string;
};

export type ProjectInsert = {
  id?: string;
  user_id?: string | null;
  name: string;
  payload: unknown;
  component_links?: unknown | null;
};

export type ProjectUpdate = Partial<Omit<ProjectInsert, "id">>;

export type AnalysisSnapshotRow = {
  id: string;
  project_id: string;
  result: unknown;
  created_at: string;
};

export type AnalysisSnapshotInsert = {
  id?: string;
  project_id: string;
  result: unknown;
};

export type AIReportRow = {
  id: string;
  project_id: string;
  analysis_snapshot_id: string | null;
  report: unknown;
  markdown_export: string | null;
  source: "anthropic" | "fallback";
  created_at: string;
};

export type AIReportInsert = {
  id?: string;
  project_id: string;
  analysis_snapshot_id?: string | null;
  report: unknown;
  markdown_export?: string | null;
  source: "anthropic" | "fallback";
};

let adminClient: SupabaseClient<Database> | null = null;

/** Server-side Supabase client (service role). Returns null if env is not configured. */
export function getSupabaseAdmin(): SupabaseClient<Database> | null {
  const config = getSupabaseConfig();
  if (!config) return null;

  if (!adminClient) {
    adminClient = createClient<Database>(config.url, config.serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }

  return adminClient;
}

export class SupabaseNotConfiguredError extends Error {
  constructor() {
    super(
      "Supabase not configured. Add to .env:\n  SUPABASE_URL=https://xxx.supabase.co\n  SUPABASE_SERVICE_ROLE_KEY=sk_...  (secret key from Supabase dashboard)",
    );
    this.name = "SupabaseNotConfiguredError";
  }
}

export function requireSupabaseAdmin(): SupabaseClient<Database> {
  const client = getSupabaseAdmin();
  if (!client) throw new SupabaseNotConfiguredError();
  return client;
}
