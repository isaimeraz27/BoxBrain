export { generateFallbackReport } from "./fallback-report.js";
export type {
  AIReport,
  AnalysisResult,
  Project,
  TopRisk,
  Warning,
  LayoutZone,
} from "./fallback-report.js";
export {
  scoreToVerdict,
  statusLabel,
  statusHeadlinePrefix,
  isActionRequired,
} from "./verdict.js";
export type { BuildabilityStatus } from "./verdict.js";
export {
  WARNING_TEMPLATES,
  renderWarningProse,
  EXECUTIVE_INTRO,
  VERDICT_CLOSING,
} from "./fallback-templates.js";
