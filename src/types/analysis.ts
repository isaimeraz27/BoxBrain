export type BuildabilityStatus =
  | "good"
  | "caution"
  | "high_risk"
  | "not_recommended";

export type WarningSeverity = "info" | "warning" | "critical";

export type ThermalRisk = "low" | "medium" | "high";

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

export type AnalysisResult = {
  buildability_score: number;
  summary: {
    status: BuildabilityStatus;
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
    risk: ThermalRisk;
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
