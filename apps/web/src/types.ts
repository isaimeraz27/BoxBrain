// BoxBrain shared types — the contract the whole dashboard renders against.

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

export type Component = {
  id: string;
  name: string;
  category: ComponentCategory;
  quantity: number;
  dimensions_mm: { width: number; height: number; depth: number };
  weight_kg?: number;
  input_voltage?: {
    min_v: number;
    max_v: number;
    nominal_v?: number;
    type: "DC" | "AC" | "PoE" | "USB" | "unknown";
  };
  output_voltage?: { nominal_v: number; type: "DC" | "AC" | "PoE" | "unknown" };
  max_power_w?: number;
  /** Rated DC output capacity (W) for power supplies — not self-consumption. */
  output_power_w?: number;
  typical_power_w?: number;
  poe_required?: boolean;
  poe_class?: string;
  poe_power_w?: number;
  poe_budget_w?: number;
  port_count?: number;
  battery_capacity_wh?: number;
  operating_temp_c?: { min: number; max: number };
  ip_rating?: string;
  nema_rating?: string;
  mounting?: "DIN rail" | "panel" | "wall" | "rack" | "adhesive" | "unknown";
  ports?: string[];
  notes?: string[];
  source_url?: string;
  product_image_url?: string;
  /** GLB URL from image-to-3D (optional; assembly viewer uses box fallback if absent). */
  mesh_url?: string;
  extraction_confidence?: "high" | "medium" | "low";
  extraction_fields_missing?: string[];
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

export type Severity = "info" | "warning" | "critical";

export type Warning = {
  code: string;
  severity: Severity;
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
    status: "good" | "caution" | "high_risk" | "not_recommended";
    headline: string;
  };
  power: { total_typical_w: number; total_max_w: number; warnings: Warning[] };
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
  wiring: { recommendations: string[]; missing_items: string[] };
  layout: { zones: LayoutZone[] };
  // AI/templated narrative for the Report tab
  report?: {
    executive_summary: string;
    top_risks: string[];
    compatibility_analysis: string;
    wiring_recommendations: string[];
    layout_recommendations: string[];
    missing_information: string[];
    final_verdict: string;
  };
  all_warnings: Warning[];
};
