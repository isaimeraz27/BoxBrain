import type { AnalysisResult } from "@boxbrain/core";
import { requireSupabaseAdmin, type AnalysisSnapshotRow } from "./client.js";

export async function saveAnalysisSnapshot(projectId: string, result: AnalysisResult) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from("analysis_snapshots")
    .insert({ project_id: projectId, result })
    .select()
    .single();

  if (error) throw new Error(`Failed to save analysis snapshot: ${error.message}`);
  return snapshotRow(data);
}

export async function getLatestAnalysisSnapshot(projectId: string) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from("analysis_snapshots")
    .select()
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch analysis snapshot: ${error.message}`);
  if (!data) return null;
  return snapshotRow(data);
}

export async function listAnalysisSnapshots(projectId: string, limit = 10) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from("analysis_snapshots")
    .select()
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to list analysis snapshots: ${error.message}`);
  return (data ?? []).map(snapshotRow);
}

function snapshotRow(row: AnalysisSnapshotRow) {
  return {
    id: row.id,
    project_id: row.project_id,
    result: row.result as AnalysisResult,
    created_at: row.created_at,
  };
}
