import type { BuildabilityStatus } from "./analysis.js";

export type VerdictConfidence = "high" | "medium" | "low";

export type TopRisk = {
  rank: number;
  title: string;
  explanation: string;
  warning_codes: string[];
  affected_components?: string[];
};

export type ReportSection = {
  title: string;
  summary: string;
  key_findings: string[];
  /** Facts taken directly from deterministic analysis — not AI-invented */
  calculated_facts?: string[];
  recommendations?: string[];
};

export type AIReportSections = {
  compatibility: ReportSection;
  power: ReportSection;
  poe: ReportSection;
  battery: ReportSection;
  thermal: ReportSection;
  environment: ReportSection;
};

export type AIReportVerdict = {
  status: BuildabilityStatus;
  headline: string;
  confidence: VerdictConfidence;
};

/**
 * Structured design-review narrative produced by the AI layer.
 * Must align with deterministic AnalysisResult — no invented specs or recalculated numbers.
 */
export type AIReport = {
  executive_summary: string;
  verdict: AIReportVerdict;
  top_risks: TopRisk[];
  sections: AIReportSections;
  wiring_recommendations: string[];
  layout_recommendations: string[];
  missing_information: string[];
  assumptions: string[];
  open_questions: string[];
  disclaimer: string;
};
