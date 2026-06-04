import type { AIReport, AnalysisResult, Project } from "../types/index.js";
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

export type ExportDesignPacketOptions = {
  /** ISO date for cover; defaults to now. */
  generatedAt?: Date;
  /** Include consolidated warning list from analysis. */
  includeAllWarnings?: boolean;
};

export type { AIReport, AnalysisResult, Project };
export type { Warning, LayoutZone, Component } from "../types/index.js";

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
