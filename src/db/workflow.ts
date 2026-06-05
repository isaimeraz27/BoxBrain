import { analyze, type AnalysisResult } from "@boxbrain/core";
import { analyzeProject } from "../api/analyze-handler.js";
import { generateReport, type ReportSource } from "../api/report-handler.js";
import { exportDesignPacket } from "../report/markdown-export.js";
import type { AIReport } from "../types/ai-report.js";
import { saveAnalysisSnapshot } from "./analysis-snapshots.js";
import { saveAIReport } from "./ai-reports.js";
import {
  createProject,
  getProjectById,
  projectRowToCoreProject,
  type CreateProjectInput,
} from "./projects.js";

export type PersistedWorkflowResult = {
  project_id: string;
  analysis_snapshot_id: string;
  ai_report_id: string;
  analysis: AnalysisResult;
  report: AIReport;
  report_source: ReportSource;
  markdown_export: string;
};

/**
 * End-to-end: save project → analyze (@boxbrain/core) → snapshot → AI report → persist.
 */
export async function runAndPersistProjectWorkflow(
  input: CreateProjectInput,
): Promise<PersistedWorkflowResult> {
  const row = await createProject(input);
  const project = projectRowToCoreProject(row);

  const analysis = analyzeProject(project);
  const snapshot = await saveAnalysisSnapshot(row.id, analysis);

  const { report, source } = await generateReport(project, analysis);
  const markdown = exportDesignPacket(project, analysis, report);

  const savedReport = await saveAIReport({
    projectId: row.id,
    report,
    source,
    analysisSnapshotId: snapshot.id,
    markdownExport: markdown,
  });

  return {
    project_id: row.id,
    analysis_snapshot_id: snapshot.id,
    ai_report_id: savedReport.id,
    analysis,
    report,
    report_source: source,
    markdown_export: markdown,
  };
}

/** Load project from DB, re-analyze, save new snapshot + report. */
export async function reanalyzeAndPersist(projectId: string) {
  const row = await getProjectById(projectId);
  if (!row) throw new Error(`Project not found: ${projectId}`);

  const project = projectRowToCoreProject(row);
  const analysis = analyze(project);
  const snapshot = await saveAnalysisSnapshot(projectId, analysis);
  const { report, source } = await generateReport(project, analysis);
  const markdown = exportDesignPacket(project, analysis, report);
  const savedReport = await saveAIReport({
    projectId,
    report,
    source,
    analysisSnapshotId: snapshot.id,
    markdownExport: markdown,
  });

  return {
    project_id: projectId,
    analysis_snapshot_id: snapshot.id,
    ai_report_id: savedReport.id,
    analysis,
    report,
    report_source: source,
    markdown_export: markdown,
  };
}
