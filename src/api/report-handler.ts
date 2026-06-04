import type { AIReport, AnalysisResult, Project } from "../types/index.js";
import { generateFallbackReport } from "../report/fallback-report.js";
import { safeParseAIReport } from "../schemas/ai-report.schema.js";

/**
 * Placeholder for OpenAI structured output.
 * TODO: Wire src/ai prompt + client; pass project + analysis only—no invented specs.
 */
async function callOpenAIForReport(
  _project: Project,
  _analysis: AnalysisResult,
): Promise<AIReport | null> {
  return null;
}

export function validateReportRequest(
  body: unknown,
): { ok: true; project: Project; analysis: AnalysisResult } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object" };
  }
  const { project, analysis } = body as Record<string, unknown>;
  if (!project || typeof project !== "object") {
    return { ok: false, error: "Missing project" };
  }
  if (!analysis || typeof analysis !== "object") {
    return { ok: false, error: "Missing analysis" };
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

export async function generateReport(
  project: Project,
  analysis: AnalysisResult,
): Promise<AIReport> {
  const fromAi = await callOpenAIForReport(project, analysis);
  if (fromAi) {
    const parsed = safeParseAIReport(fromAi);
    if (parsed.success) {
      return parsed.data;
    }
  }
  return generateFallbackReport(project, analysis);
}

export async function handleReport(body: unknown): Promise<AIReport> {
  const validated = validateReportRequest(body);
  if (!validated.ok) {
    throw new ReportValidationError(validated.error);
  }
  return generateReport(validated.project, validated.analysis);
}

export class ReportValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "ReportValidationError";
  }
}
