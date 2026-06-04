export type {
  Component,
  ComponentCategory,
  MountingType,
  OutputVoltageType,
  VoltageType,
} from "./component.js";

export type {
  HumidityLevel,
  LocationType,
  Project,
  SunExposure,
} from "./project.js";

export type {
  AnalysisResult,
  BuildabilityStatus,
  LayoutZone,
  ThermalRisk,
  Warning,
  WarningSeverity,
} from "./analysis.js";

export type {
  AIReport,
  AIReportSections,
  AIReportVerdict,
  ReportSection,
  TopRisk,
  VerdictConfidence,
} from "./ai-report.js";

export {
  WARNING_CODES,
  DEMO_EXPECTED_WARNING_CODES,
  type WarningCode,
  type DemoExpectedWarningCode,
} from "../warnings/index.js";
