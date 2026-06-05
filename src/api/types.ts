/**
 * API request/response types for BoxBrain analyze → report flow.
 * Domain types are re-exported from `src/types` — do not duplicate them here.
 */

export type {
  AIReport,
  AIReportSections,
  AIReportVerdict,
  AnalysisResult,
  BuildabilityStatus,
  Component,
  ComponentCategory,
  LayoutZone,
  Project,
  ReportSection,
  TopRisk,
  VerdictConfidence,
  Warning,
  WarningSeverity,
} from "../types/index.js";

import type { AIReport, AnalysisResult, Project } from "../types/index.js";

export type AnalyzeRequest = {
  project: Project;
};

export type AnalyzeResponse = {
  analysis: AnalysisResult;
};

export type ReportRequest = {
  project: Project;
  analysis: AnalysisResult;
};

export type ReportResponse = {
  report: AIReport;
};

export type AnalyzeAndReportRequest = {
  project: Project;
};

export type AnalyzeAndReportResponse = {
  analysis: AnalysisResult;
  report: AIReport;
};

export type ApiErrorBody = {
  error: string;
  code?: string;
  details?: unknown;
};
