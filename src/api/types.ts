/**
 * API request/response types for BoxBrain analyze → report flow.
 * Domain types re-exported from @boxbrain/core.
 */

export type {
  AnalysisResult,
  Component,
  LayoutZone,
  Project,
  SummaryStatus,
  Warning,
} from "@boxbrain/core";

export type { SummaryStatus as BuildabilityStatus } from "@boxbrain/core";

import type { AIReport } from "../types/ai-report.js";
import type { AnalysisResult, Project } from "@boxbrain/core";

export type { AIReport };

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
