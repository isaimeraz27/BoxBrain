export { generateFallbackReport } from "./fallback-report.js";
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
export {
  exportDesignPacket,
  DESIGN_PACKET_DISCLAIMER,
} from "./markdown-export.js";
