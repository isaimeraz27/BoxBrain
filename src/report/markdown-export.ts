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
} from "./markdown-sections";

/**
 * Minimal local types aligned with AI Hackathon Ideas.md.
 * Replace with shared schema types (e.g. from Zod) when available.
 */

export type Warning = {
  code: string;
  severity: "info" | "warning" | "critical";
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

export type Component = {
  id: string;
  name: string;
  category: string;
  quantity: number;
  dimensions_mm: { width: number; height: number; depth: number };
  weight_kg?: number;
  input_voltage?: {
    min_v: number;
    max_v: number;
    nominal_v?: number;
    type: string;
  };
  output_voltage?: { nominal_v: number; type: string };
  max_power_w?: number;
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
  mounting?: string;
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
    location_type: string;
    min_temp_c: number;
    max_temp_c: number;
    sun_exposure?: string;
    humidity?: string;
  };
  requirements: {
    desired_backup_runtime_hours?: number;
    service_clearance_mm?: number;
    preferred_mounting?: string[];
  };
  components: Component[];
};

export type AnalysisResult = {
  buildability_score: number;
  summary: {
    status: "good" | "caution" | "high_risk" | "not_recommended";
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

/** Narrative blocks filled by AI; must not override deterministic numbers. */
export type AIReport = {
  executive_summary: string;
  top_risks: string[];
  recommendations: string[];
  compatibility_analysis: string;
  wiring_recommendations: string;
  layout_recommendations: string;
  assumptions: string[];
  missing_information: string[];
  final_verdict: string;
};

export type ExportDesignPacketOptions = {
  /** ISO date for cover; defaults to now. */
  generatedAt?: Date;
  /** Include consolidated warning list from analysis. */
  includeAllWarnings?: boolean;
};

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

// Re-export section helpers for tests or partial exports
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
} from "./markdown-sections";

export { DESIGN_PACKET_DISCLAIMER } from "./disclaimer";
