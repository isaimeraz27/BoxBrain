import type { AIReport, AnalysisResult, Project } from "./types";

/**
 * Placeholder for OpenAI structured output.
 * TODO: Wire src/ai prompt + client; pass project + analysis only—no invented specs.
 */
async function callOpenAIForReport(
  _project: Project,
  _analysis: AnalysisResult
): Promise<AIReport | null> {
  return null;
}

function buildStubReport(project: Project, analysis: AnalysisResult): AIReport {
  const topRisks = analysis.all_warnings
    .filter((w) => w.severity === "critical" || w.severity === "warning")
    .slice(0, 5)
    .map((w) => `${w.title}: ${w.message}`);

  return {
    executive_summary: `Preliminary design review for "${project.name}" (buildability score ${analysis.buildability_score}/100). ${analysis.summary.headline} This is stub output until the AI report agent is connected.`,
    top_risks: topRisks.length > 0 ? topRisks : ["No warnings in analysis payload."],
    compatibility_analysis:
      "Deterministic checks show battery runtime and cold-weather rating gaps, 12 V vs 48 V power path mismatch, and elevated thermal risk in a sealed outdoor pedestal with direct sun. PoE budget appears marginally adequate at max camera draw. Volume utilization is moderate but does not guarantee physical fit or wire routing clearance.",
    wiring_recommendations: analysis.wiring.recommendations,
    layout_recommendations: [
      "Keep battery and AC/DC power supply in the bottom zone.",
      "Place Jetson and router in the middle with port-facing service clearance.",
      "Mount PoE switch on DIN rail with slack for camera homeruns.",
      "Plan bottom-to-top airflow path if vents or fan are added later.",
    ],
    missing_information: [
      ...analysis.wiring.missing_items,
      "Confirmed DC-DC converter ratings and efficiency",
      "Actual camera power draw in day vs IR/night modes",
    ],
    final_verdict:
      "Preliminary verdict: High risk but prototypeable with changes. Do not treat as production-ready until power conversion, thermal design, fusing, grounding, and outdoor cable entry are reviewed by a qualified engineer or installer.",
    verdict_category: "high_risk",
    generated_at: new Date().toISOString(),
    _stub: true,
  };
}

export function validateReportRequest(
  body: unknown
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
  analysis: AnalysisResult
): Promise<AIReport> {
  const fromAi = await callOpenAIForReport(project, analysis);
  if (fromAi) {
    return fromAi;
  }
  return buildStubReport(project, analysis);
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
