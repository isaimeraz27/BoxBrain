import type { AIReport } from "../types/ai-report.js";
import { requireSupabaseAdmin, type AIReportRow } from "./client.js";

export type ReportSource = "anthropic" | "fallback";

export async function saveAIReport(input: {
  projectId: string;
  report: AIReport;
  source: ReportSource;
  analysisSnapshotId?: string | null;
  markdownExport?: string | null;
}) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from("ai_reports")
    .insert({
      project_id: input.projectId,
      analysis_snapshot_id: input.analysisSnapshotId ?? null,
      report: input.report,
      markdown_export: input.markdownExport ?? null,
      source: input.source,
    })
    .select()
    .single();

  if (error) throw new Error(`Failed to save AI report: ${error.message}`);
  return reportRow(data);
}

export async function getLatestAIReport(projectId: string) {
  const supabase = requireSupabaseAdmin();
  const { data, error } = await supabase
    .from("ai_reports")
    .select()
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Failed to fetch AI report: ${error.message}`);
  if (!data) return null;
  return reportRow(data);
}

function reportRow(row: AIReportRow) {
  return {
    id: row.id,
    project_id: row.project_id,
    analysis_snapshot_id: row.analysis_snapshot_id,
    report: row.report as AIReport,
    markdown_export: row.markdown_export,
    source: row.source,
    created_at: row.created_at,
  };
}
