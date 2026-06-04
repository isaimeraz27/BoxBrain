import {
  EXECUTIVE_INTRO,
  SECTION_INTROS,
  VERDICT_CLOSING,
  renderWarningProse,
} from "./fallback-templates.js";
import {
  scoreToVerdict,
  statusHeadlinePrefix,
  statusLabel,
  type BuildabilityStatus,
} from "./verdict.js";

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
  components: Array<{ id: string; name: string; category?: string }>;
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

export type TopRisk = {
  title: string;
  severity: Warning["severity"];
  description: string;
  code: string;
};

export type AIReport = {
  executive_summary: string;
  headline: string;
  top_risks: TopRisk[];
  compatibility: {
    power: string;
    poe: string;
    battery: string;
    physical_fit: string;
    environment: string;
    thermal: string;
  };
  wiring_recommendations: string[];
  layout_recommendations: string[];
  missing_information: string[];
  verdict: {
    status: BuildabilityStatus;
    label: string;
    buildability_score: number;
    summary: string;
  };
  disclaimer: string;
};

function templateVars(
  project: Project,
  analysis: AnalysisResult
): Record<string, string | number | undefined> {
  return {
    runtime_typical_h: analysis.battery.estimated_runtime_hours_typical,
    runtime_max_h: analysis.battery.estimated_runtime_hours_max,
    desired_runtime_h:
      analysis.battery.desired_runtime_hours ??
      project.requirements.desired_backup_runtime_hours,
    battery_min_c: analysis.environment.min_component_temp_c,
    project_min_c: analysis.environment.project_min_temp_c,
    project_max_c: analysis.environment.project_max_temp_c,
    required_poe_w: analysis.poe.required_poe_w,
    available_poe_w: analysis.poe.available_poe_w,
    port_count_required: analysis.poe.port_count_required,
    port_count_available: analysis.poe.port_count_available,
    utilization_percent: analysis.physical_fit.utilization_percent,
    heat_load_w: analysis.thermal.estimated_heat_load_w,
    thermal_risk: analysis.thermal.risk,
    total_typical_w: analysis.power.total_typical_w,
    total_max_w: analysis.power.total_max_w,
    sun_exposure: project.environment.sun_exposure ?? "unknown",
  };
}

function sectionFromWarnings(
  sectionKey: keyof typeof SECTION_INTROS,
  warnings: Warning[],
  vars: Record<string, string | number | undefined>,
  metricsLine: string
): string {
  const intro = SECTION_INTROS[sectionKey];
  if (warnings.length === 0) {
    return `${intro} ${metricsLine} No warnings in this category.`;
  }
  const bodies = warnings.map((w) => renderWarningProse(w, vars));
  return `${intro} ${metricsLine}\n\n${bodies.join("\n\n")}`;
}

function buildTopRisks(
  project: Project,
  analysis: AnalysisResult
): TopRisk[] {
  const critical = analysis.all_warnings.filter((w) => w.severity === "critical");
  const warnings = analysis.all_warnings.filter((w) => w.severity === "warning");
  const ordered = [...critical, ...warnings];
  const vars = templateVars(project, analysis);

  return ordered.slice(0, 8).map((w) => ({
    title: w.title,
    severity: w.severity,
    code: w.code,
    description: renderWarningProse(w, vars),
  }));
}

function buildMissingInformation(analysis: AnalysisResult): string[] {
  const items = new Set<string>(analysis.wiring.missing_items);
  for (const w of analysis.all_warnings) {
    if (w.code === "MISSING_SPEC" || w.code === "POWER_DATA_MISSING") {
      items.add(w.message);
    }
    if (w.code === "POWER_ARCHITECTURE_INCOMPLETE") {
      items.add(w.title);
    }
  }
  return [...items];
}

function layoutRecommendations(
  project: Project,
  analysis: AnalysisResult
): string[] {
  const recs: string[] = [];
  for (const zone of analysis.layout.zones) {
    const parts = zone.components.length
      ? zone.components.join(", ")
      : "no components assigned";
    const note =
      zone.notes && zone.notes.length > 0 ? ` Notes: ${zone.notes.join("; ")}` : "";
    recs.push(
      `${zone.name} (${zone.x}, ${zone.y}, ${zone.width}×${zone.height}): ${parts}.${note}`
    );
  }
  const clearance = project.requirements.service_clearance_mm;
  if (clearance !== undefined) {
    recs.push(
      `Maintain at least ${clearance} mm service clearance around compute and router ports per project requirements.`
    );
  }
  if (project.enclosure.sealed && !project.enclosure.has_fan) {
    recs.push(
      "Sealed enclosure without fan: favor bottom-to-top airflow path in layout planning and leave space for future vent or fan retrofit if thermal warnings apply."
    );
  }
  return recs;
}

function buildVerdictSummary(
  status: BuildabilityStatus,
  analysis: AnalysisResult,
  criticalCount: number
): string {
  const prefix = statusHeadlinePrefix(status);
  const parts = [prefix + ".", analysis.summary.headline];
  if (criticalCount > 0) {
    parts.push(
      `${criticalCount} critical issue(s) require attention before treating this design as prototype-ready.`
    );
  }
  parts.push(VERDICT_CLOSING);
  return parts.join(" ");
}

/**
 * Template-based design review report from deterministic analysis only.
 * Does not call external AI; does not invent specifications.
 */
export function generateFallbackReport(
  project: Project,
  analysis: AnalysisResult
): AIReport {
  const vars = templateVars(project, analysis);
  const status = scoreToVerdict(analysis.buildability_score);
  const criticalCount = analysis.all_warnings.filter(
    (w) => w.severity === "critical"
  ).length;

  const powerMetrics = `Typical ${analysis.power.total_typical_w} W, max ${analysis.power.total_max_w} W.`;
  const poeMetrics = `Required ${analysis.poe.required_poe_w} W on ${analysis.poe.port_count_required} port(s); available ${analysis.poe.available_poe_w} W / ${analysis.poe.port_count_available} port(s).`;
  const batteryMetrics = `Capacity ${analysis.battery.capacity_wh} Wh; estimated runtime ${analysis.battery.estimated_runtime_hours_typical} h typical / ${analysis.battery.estimated_runtime_hours_max} h max.`;
  const physicalMetrics = `Utilization ${analysis.physical_fit.utilization_percent}% (${analysis.physical_fit.component_volume_cm3} cm³ components in ${analysis.physical_fit.enclosure_volume_cm3} cm³ enclosure).`;
  const envMetrics = `Project ambient ${analysis.environment.project_min_temp_c}°C to ${analysis.environment.project_max_temp_c}°C; component ratings span ${analysis.environment.min_component_temp_c}°C to ${analysis.environment.max_component_temp_c}°C.`;
  const thermalMetrics = `Estimated heat load ${analysis.thermal.estimated_heat_load_w} W; risk level ${analysis.thermal.risk}.`;

  const compatibility = {
    power: sectionFromWarnings(
      "power",
      analysis.power.warnings,
      vars,
      powerMetrics
    ),
    poe: sectionFromWarnings("poe", analysis.poe.warnings, vars, poeMetrics),
    battery: sectionFromWarnings(
      "battery",
      analysis.battery.warnings,
      vars,
      batteryMetrics
    ),
    physical_fit: sectionFromWarnings(
      "physical",
      analysis.physical_fit.warnings,
      vars,
      physicalMetrics
    ),
    environment: sectionFromWarnings(
      "environment",
      analysis.environment.warnings,
      vars,
      envMetrics
    ),
    thermal: sectionFromWarnings(
      "thermal",
      analysis.thermal.warnings,
      vars,
      thermalMetrics
    ),
  };

  const topRisks = buildTopRisks(project, analysis);
  const executiveSummary = [
    EXECUTIVE_INTRO[status],
    `Project "${project.name}" scored ${analysis.buildability_score}/100 (${statusLabel(status)}).`,
    analysis.summary.headline,
    criticalCount > 0
      ? `${criticalCount} critical warning(s) and ${analysis.all_warnings.length} total warning(s) from the rules engine.`
      : `${analysis.all_warnings.length} warning(s) from the rules engine.`,
  ].join(" ");

  const headline =
    analysis.summary.headline ||
    `${statusLabel(status)} — ${project.name} (${analysis.buildability_score}/100)`;

  return {
    executive_summary: executiveSummary,
    headline,
    top_risks: topRisks,
    compatibility,
    wiring_recommendations: [...analysis.wiring.recommendations],
    layout_recommendations: layoutRecommendations(project, analysis),
    missing_information: buildMissingInformation(analysis),
    verdict: {
      status,
      label: statusLabel(status),
      buildability_score: analysis.buildability_score,
      summary: buildVerdictSummary(status, analysis, criticalCount),
    },
    disclaimer: VERDICT_CLOSING,
  };
}
