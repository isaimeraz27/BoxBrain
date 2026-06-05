import type { AIReport, AnalysisResult, Project } from "../types/index.js";
import { callAnthropicForReport } from "../ai/anthropic-report.js";
import { generateFallbackReport } from "../report/fallback-report.js";

export function validateReportRequest(
  body: unknown,
): { ok: true; project: Project; analysis: AnalysisResult } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object" };
  }
  const record = body as Record<string, unknown>;
  const { project } = record;
  const analysis = record.analysis ?? record.result;
  if (!project || typeof project !== "object") {
    return { ok: false, error: "Missing project" };
  }
  if (!analysis || typeof analysis !== "object") {
    return { ok: false, error: "Missing analysis (or result)" };
  }
  const p = project as Project;
  const a = analysis as AnalysisResult;
  if (typeof a.buildability_score !== "number" || !Array.isArray(a.all_warnings)) {
    return { ok: false, error: "Invalid analysis: expected buildability_score and all_warnings" };
  }
  if (!p.id || !p.name) {
    return { ok: false, error: "Invalid project: expected id and name" };
  }
  return { ok: true, project: p, analysis: a };
}

export type ReportSource = "anthropic" | "fallback";

export type GenerateReportResult = {
  report: AIReport;
  source: ReportSource;
};

export async function generateReport(
  project: Project,
  analysis: AnalysisResult,
): Promise<GenerateReportResult> {
  const fromAnthropic = await callAnthropicForReport(project, analysis);
  if (fromAnthropic) {
    return { report: fromAnthropic, source: "anthropic" };
  }
  return {
    report: generateFallbackReport(project, analysis),
    source: "fallback",
  };
}

export async function handleReport(body: unknown): Promise<AIReport> {
  const validated = validateReportRequest(body);
  if (!validated.ok) {
    throw new ReportValidationError(validated.error);
  }
  const { report } = await generateReport(validated.project, validated.analysis);
  return report;
}

export class ReportValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "ReportValidationError";
  }
}
