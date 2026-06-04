import type {
  AIReport as StructuredAIReport,
  AnalysisResult,
  Project,
} from "../types/index.js";
import type { AIReport as ApiAIReport } from "../api/types.js";
import type { AIReport as FallbackAIReport } from "./fallback-report.js";
import {
  allWarningsSection,
  analysisTablesSection,
  assumptionsAndOpenQuestionsSection,
  componentTableSection,
  coverSection,
  disclaimerSection,
  executiveSummarySection,
  risksAndRecommendationsSection,
  verdictSection,
  wiringAndLayoutSection,
} from "./markdown-sections.js";

/**
 * Narrative input for Markdown export (AI-filled blocks).
 * Flat shape for hackathon markdown; adapters map from API / Zod / fallback reports.
 */
export type AIReport = {
  executive_summary: string;
  top_risks: string[];
  recommendations: string[];
  compatibility_analysis: string;
  wiring_recommendations: string | string[];
  layout_recommendations: string | string[];
  assumptions: string[];
  missing_information: string[];
  final_verdict: string;
};

export type ExportDesignPacketOptions = {
  /** ISO date for cover; defaults to now. */
  generatedAt?: Date;
  /** Include consolidated warning list from analysis. */
  includeAllWarnings?: boolean;
};

export type { AnalysisResult, Project };
export type { Warning, LayoutZone, Component } from "../types/index.js";

/** Map `/api/report` stub or OpenAI payload into export narrative shape. */
export function adaptApiAIReport(report: ApiAIReport): AIReport {
  return {
    executive_summary: report.executive_summary,
    top_risks: report.top_risks,
    recommendations: [],
    compatibility_analysis: report.compatibility_analysis,
    wiring_recommendations: report.wiring_recommendations,
    layout_recommendations: report.layout_recommendations,
    assumptions: report._stub
      ? ["Report generated from API stub until OpenAI integration is wired."]
      : [],
    missing_information: report.missing_information,
    final_verdict: report.final_verdict,
  };
}

/** Map Zod-validated structured AI report (`src/types/ai-report.ts`). */
export function adaptStructuredAIReport(report: StructuredAIReport): AIReport {
  const sectionSummaries = [
    report.sections.compatibility.summary,
    report.sections.power.summary,
    report.sections.poe.summary,
    report.sections.battery.summary,
    report.sections.thermal.summary,
    report.sections.environment.summary,
  ].filter(Boolean);

  const recommendations = [
    ...report.sections.compatibility.recommendations ?? [],
    ...report.sections.power.recommendations ?? [],
    ...report.sections.poe.recommendations ?? [],
    ...report.sections.battery.recommendations ?? [],
    ...report.sections.thermal.recommendations ?? [],
    ...report.sections.environment.recommendations ?? [],
  ];

  return {
    executive_summary: report.executive_summary,
    top_risks: report.top_risks.map(
      (r) => `**${r.title}** — ${r.explanation}`,
    ),
    recommendations,
    compatibility_analysis: sectionSummaries.join("\n\n"),
    wiring_recommendations: report.wiring_recommendations,
    layout_recommendations: report.layout_recommendations,
    assumptions: report.assumptions,
    missing_information: [
      ...report.missing_information,
      ...report.open_questions,
    ],
    final_verdict: `${report.verdict.headline}\n\n${report.disclaimer}`.trim(),
  };
}

/** Map template-only fallback report (no external AI). */
export function adaptFallbackAIReport(report: FallbackAIReport): AIReport {
  const compatibility = [
    report.compatibility.power,
    report.compatibility.poe,
    report.compatibility.battery,
    report.compatibility.physical_fit,
    report.compatibility.environment,
    report.compatibility.thermal,
  ].join("\n\n");

  return {
    executive_summary: report.executive_summary,
    top_risks: report.top_risks.map(
      (r) => `**${r.title}** (${r.severity}) — ${r.description}`,
    ),
    recommendations: [
      ...report.wiring_recommendations,
      ...report.layout_recommendations,
    ],
    compatibility_analysis: compatibility,
    wiring_recommendations: report.wiring_recommendations,
    layout_recommendations: report.layout_recommendations,
    assumptions: ["Generated from deterministic rules engine templates only."],
    missing_information: report.missing_information,
    final_verdict: report.verdict.summary,
  };
}

/**
 * Builds a downloadable Markdown design review packet.
 * Tables and numeric analysis come from `analysis`; narrative from `aiReport`.
 */
export function exportDesignPacket(
  project: Project,
  analysis: AnalysisResult,
  aiReport: AIReport,
  options: ExportDesignPacketOptions = {},
): string {
  const { generatedAt = new Date(), includeAllWarnings = true } = options;

  const sections = [
    coverSection(project, analysis, generatedAt),
    executiveSummarySection(aiReport),
    componentTableSection(project),
    analysisTablesSection(analysis),
    includeAllWarnings ? allWarningsSection(analysis) : "",
    risksAndRecommendationsSection(aiReport),
    wiringAndLayoutSection(project, analysis, aiReport),
    assumptionsAndOpenQuestionsSection(aiReport),
    verdictSection(aiReport),
    disclaimerSection(),
  ];

  return sections.filter((s) => s.length > 0).join("\n---\n\n");
}

// Re-export section helpers for tests or partial exports
export {
  coverSection,
  executiveSummarySection,
  componentTableSection,
  analysisTablesSection,
  risksAndRecommendationsSection,
  wiringAndLayoutSection,
  assumptionsAndOpenQuestionsSection,
  verdictSection,
  disclaimerSection,
} from "./markdown-sections.js";

export { DESIGN_PACKET_DISCLAIMER } from "./disclaimer.js";
