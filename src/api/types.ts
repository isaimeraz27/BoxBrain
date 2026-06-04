/**
 * API request/response types for BoxBrain analyze → report flow.
 * Domain shapes mirror AI Hackathon Ideas.md; kept here so api/ is self-contained.
 */

// --- Domain (aligned with product spec) ---

export type ComponentCategory =
  | "compute"
  | "camera"
  | "router"
  | "switch"
  | "battery"
  | "power_supply"
  | "fan"
  | "sensor"
  | "relay"
  | "enclosure"
  | "other";

export type VoltageSpec = {
  min_v: number;
  max_v: number;
  nominal_v?: number;
  type: "DC" | "AC" | "PoE" | "USB" | "unknown";
};

export type OutputVoltageSpec = {
  nominal_v: number;
  type: "DC" | "AC" | "PoE" | "unknown";
};

export type Component = {
  id: string;
  name: string;
  category: ComponentCategory;
  quantity: number;
  dimensions_mm: {
    width: number;
    height: number;
    depth: number;
  };
  weight_kg?: number;
  input_voltage?: VoltageSpec;
  output_voltage?: OutputVoltageSpec;
  max_power_w?: number;
  typical_power_w?: number;
  poe_required?: boolean;
  poe_class?: string;
  poe_power_w?: number;
  poe_budget_w?: number;
  port_count?: number;
  battery_capacity_wh?: number;
  operating_temp_c?: {
    min: number;
    max: number;
  };
  ip_rating?: string;
  nema_rating?: string;
  mounting?: "DIN rail" | "panel" | "wall" | "rack" | "adhesive" | "unknown";
  ports?: string[];
  notes?: string[];
  source_url?: string;
};

export type Project = {
  id: string;
  name: string;
  enclosure: {
    width_mm: number;
    height_mm: number;
    depth_mm: number;
    material?: string;
    sealed?: boolean;
    has_fan?: boolean;
    has_vents?: boolean;
  };
  environment: {
    location_type: "indoor" | "outdoor" | "vehicle" | "industrial" | "unknown";
    min_temp_c: number;
    max_temp_c: number;
    sun_exposure?: "none" | "partial" | "direct" | "unknown";
    humidity?: "low" | "medium" | "high" | "unknown";
  };
  requirements: {
    desired_backup_runtime_hours?: number;
    service_clearance_mm?: number;
    preferred_mounting?: string[];
  };
  components: Component[];
};

export type WarningSeverity = "info" | "warning" | "critical";

export type Warning = {
  code: string;
  severity: WarningSeverity;
  title: string;
  message: string;
  affected_components?: string[];
};

export type LayoutZone = {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  components: string[];
  notes?: string[];
};

export type AnalysisSummaryStatus =
  | "good"
  | "caution"
  | "high_risk"
  | "not_recommended";

export type AnalysisResult = {
  buildability_score: number;
  summary: {
    status: AnalysisSummaryStatus;
    headline: string;
  };
  power: {
    total_typical_w: number;
    total_max_w: number;
    warnings: Warning[];
  };
  poe: {
    required_poe_w: number;
    available_poe_w: number;
    port_count_required: number;
    port_count_available: number;
    warnings: Warning[];
  };
  battery: {
    capacity_wh: number;
    estimated_runtime_hours_typical: number;
    estimated_runtime_hours_max: number;
    desired_runtime_hours?: number;
    warnings: Warning[];
  };
  physical_fit: {
    enclosure_volume_cm3: number;
    component_volume_cm3: number;
    utilization_percent: number;
    warnings: Warning[];
  };
  environment: {
    min_component_temp_c: number;
    max_component_temp_c: number;
    project_min_temp_c: number;
    project_max_temp_c: number;
    warnings: Warning[];
  };
  thermal: {
    estimated_heat_load_w: number;
    risk: "low" | "medium" | "high";
    warnings: Warning[];
  };
  wiring: {
    recommendations: string[];
    missing_items: string[];
  };
  layout: {
    zones: LayoutZone[];
  };
  all_warnings: Warning[];
};

/** Minimal AI report shape for API stub; full schema may live in src/report later. */
export type AIReportVerdict =
  | "likely_buildable"
  | "buildable_with_changes"
  | "high_risk"
  | "not_recommended";

export type AIReport = {
  executive_summary: string;
  top_risks: string[];
  compatibility_analysis: string;
  wiring_recommendations: string[];
  layout_recommendations: string[];
  missing_information: string[];
  final_verdict: string;
  verdict_category: AIReportVerdict;
  /** ISO timestamp when report was generated */
  generated_at: string;
  /** Stub flag until OpenAI integration is wired */
  _stub?: boolean;
};

// --- Endpoint contracts ---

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
