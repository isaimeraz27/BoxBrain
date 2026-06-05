import type {
  AIReport,
  AnalysisResult,
  Project,
  ReportSection,
  TopRisk,
  VerdictConfidence,
  Warning,
} from "../types/index.js";
import { WARNING_CODES } from "../warnings/codes.js";
import {
  EXECUTIVE_INTRO,
  SECTION_INTROS,
  SECTION_TITLES,
  VERDICT_CLOSING,
  renderWarningProse,
} from "./fallback-templates.js";
import {
  scoreToVerdict,
  statusHeadlinePrefix,
  statusLabel,
} from "./verdict.js";

function templateVars(
  project: Project,
  analysis: AnalysisResult,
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

function buildSection(
  title: string,
  introKey: keyof typeof SECTION_INTROS,
  warnings: Warning[],
  vars: Record<string, string | number | undefined>,
  metricsLine: string,
  calculatedFacts: string[],
): ReportSection {
  const intro = SECTION_INTROS[introKey];
  const keyFindings = warnings.map((w) => renderWarningProse(w, vars));
  const summary =
    warnings.length === 0
      ? `${intro} ${metricsLine} No warnings in this category.`
      : `${intro} ${metricsLine}`;

  return {
    title,
    summary,
    key_findings: keyFindings,
    calculated_facts: calculatedFacts,
  };
}

function buildTopRisks(
  project: Project,
  analysis: AnalysisResult,
): TopRisk[] {
  const critical = analysis.all_warnings.filter((w) => w.severity === "critical");
  const warnings = analysis.all_warnings.filter((w) => w.severity === "warning");
  const ordered = [...critical, ...warnings];
  const vars = templateVars(project, analysis);

  return ordered.slice(0, 8).map((w, index) => ({
    rank: index + 1,
    title: w.title,
    explanation: renderWarningProse(w, vars),
    warning_codes: [w.code],
    affected_components: w.affected_components,
  }));
}

function buildMissingInformation(analysis: AnalysisResult): string[] {
  const items = new Set<string>(analysis.wiring.missing_items);
  for (const w of analysis.all_warnings) {
    if (
      w.code === WARNING_CODES.MISSING_SPEC ||
      w.code === WARNING_CODES.MISSING_POWER_SPEC ||
      w.code === WARNING_CODES.BATTERY_SPEC_UNKNOWN ||
      w.code === WARNING_CODES.POE_SPEC_UNKNOWN
    ) {
      items.add(w.message);
    }
    if (w.code === WARNING_CODES.MISSING_VOLTAGE_CONVERSION) {
      items.add(w.title);
    }
  }
  return [...items];
}

function layoutRecommendations(
  project: Project,
  analysis: AnalysisResult,
): string[] {
  const recs: string[] = [];
  for (const zone of analysis.layout.zones) {
    const parts = zone.components.length
      ? zone.components.join(", ")
      : "no components assigned";
    const note =
      zone.notes && zone.notes.length > 0
        ? ` Notes: ${zone.notes.join("; ")}`
        : "";
    recs.push(
      `${zone.name} (${zone.x}, ${zone.y}, ${zone.width}×${zone.height}): ${parts}.${note}`,
    );
  }
  const clearance = project.requirements.service_clearance_mm;
  if (clearance !== undefined) {
    recs.push(
      `Maintain at least ${clearance} mm service clearance around compute and router ports per project requirements.`,
    );
  }
  if (project.enclosure.sealed && !project.enclosure.has_fan) {
    recs.push(
      "Sealed enclosure without fan: favor bottom-to-top airflow path in layout planning and leave space for future vent or fan retrofit if thermal warnings apply.",
    );
  }
  return recs;
}

function computeConfidence(analysis: AnalysisResult): VerdictConfidence {
  const missingCodes = new Set<string>([
    WARNING_CODES.MISSING_SPEC,
    WARNING_CODES.MISSING_POWER_SPEC,
    WARNING_CODES.BATTERY_SPEC_UNKNOWN,
    WARNING_CODES.POE_SPEC_UNKNOWN,
  ]);
  const missing = analysis.all_warnings.filter((w) => missingCodes.has(w.code));
  if (missing.some((w) => w.severity === "critical")) return "low";
  if (missing.length > 0) return "medium";
  if (analysis.all_warnings.length >= 5) return "medium";
  return "high";
}

function buildVerdictHeadline(
  analysis: AnalysisResult,
  status: ReturnType<typeof scoreToVerdict>,
): string {
  return (
    analysis.summary.headline ||
    `${statusLabel(status)} — buildability score ${analysis.buildability_score}/100`
  );
}

function buildOpenQuestions(analysis: AnalysisResult): string[] {
  const questions: string[] = [];
  if (
    analysis.all_warnings.some(
      (w) => w.code === WARNING_CODES.MISSING_VOLTAGE_CONVERSION,
    )
  ) {
    questions.push(
      "Which DC rails (12 V, 48 V) are active during AC outage, and through which converters?",
    );
  }
  if (
    analysis.all_warnings.some(
      (w) => w.code === WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
    )
  ) {
    questions.push(
      "What DC-DC boost or UPS path connects the 12 V battery to the 48 V PoE switch input?",
    );
  }
  if (
    analysis.all_warnings.some(
      (w) =>
        w.code === WARNING_CODES.THERMAL_HIGH_SEALED ||
        w.code === WARNING_CODES.THERMAL_MEDIUM,
    )
  ) {
    questions.push(
      "Will passive sealing suffice, or are vents/fan required for sustained AI workloads in direct sun?",
    );
  }
  return questions;
}

/**
 * Template-based design review report from deterministic analysis only.
 * Does not call external AI; does not invent specifications.
 */
export function generateFallbackReport(
  project: Project,
  analysis: AnalysisResult,
): AIReport {
  const vars = templateVars(project, analysis);
  const status = scoreToVerdict(analysis.buildability_score);
  const criticalCount = analysis.all_warnings.filter(
    (w) => w.severity === "critical",
  ).length;

  const powerFacts = [
    `Typical load: ${analysis.power.total_typical_w} W`,
    `Maximum load: ${analysis.power.total_max_w} W`,
  ];
  const poeFacts = [
    `Required: ${analysis.poe.required_poe_w} W on ${analysis.poe.port_count_required} port(s)`,
    `Available: ${analysis.poe.available_poe_w} W / ${analysis.poe.port_count_available} port(s)`,
  ];
  const batteryFacts = [
    `Capacity: ${analysis.battery.capacity_wh} Wh`,
    `Estimated runtime: ${analysis.battery.estimated_runtime_hours_typical} h typical / ${analysis.battery.estimated_runtime_hours_max} h max`,
  ];
  const physicalFacts = [
    `Utilization: ${analysis.physical_fit.utilization_percent}%`,
    `Component volume: ${analysis.physical_fit.component_volume_cm3} cm³ in ${analysis.physical_fit.enclosure_volume_cm3} cm³ enclosure`,
  ];
  const envFacts = [
    `Project ambient: ${analysis.environment.project_min_temp_c}°C to ${analysis.environment.project_max_temp_c}°C`,
    `Component ratings span: ${analysis.environment.min_component_temp_c}°C to ${analysis.environment.max_component_temp_c}°C`,
  ];
  const thermalFacts = [
    `Heat load: ${analysis.thermal.estimated_heat_load_w} W`,
    `Risk level: ${analysis.thermal.risk}`,
  ];

  const compatibilityWarnings = [
    ...analysis.power.warnings.filter(
      (w) => w.code === WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
    ),
    ...analysis.physical_fit.warnings,
  ];

  const sections = {
    compatibility: buildSection(
      SECTION_TITLES.compatibility,
      "physical",
      compatibilityWarnings,
      vars,
      `Volume utilization ${analysis.physical_fit.utilization_percent}%.`,
      [...powerFacts.filter((_, i) => i === 0), ...physicalFacts],
    ),
    power: buildSection(
      SECTION_TITLES.power,
      "power",
      analysis.power.warnings,
      vars,
      `Typical ${analysis.power.total_typical_w} W, max ${analysis.power.total_max_w} W.`,
      powerFacts,
    ),
    poe: buildSection(
      SECTION_TITLES.poe,
      "poe",
      analysis.poe.warnings,
      vars,
      `Required ${analysis.poe.required_poe_w} W; available ${analysis.poe.available_poe_w} W.`,
      poeFacts,
    ),
    battery: buildSection(
      SECTION_TITLES.battery,
      "battery",
      analysis.battery.warnings,
      vars,
      `Capacity ${analysis.battery.capacity_wh} Wh; runtime ${analysis.battery.estimated_runtime_hours_typical} h typical.`,
      batteryFacts,
    ),
    thermal: buildSection(
      SECTION_TITLES.thermal,
      "thermal",
      analysis.thermal.warnings,
      vars,
      `Heat load ${analysis.thermal.estimated_heat_load_w} W; risk ${analysis.thermal.risk}.`,
      thermalFacts,
    ),
    environment: buildSection(
      SECTION_TITLES.environment,
      "environment",
      analysis.environment.warnings,
      vars,
      `Ambient ${analysis.environment.project_min_temp_c}°C to ${analysis.environment.project_max_temp_c}°C.`,
      envFacts,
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

  const verdictHeadline = buildVerdictHeadline(analysis, status);
  const verdictSummary = [
    statusHeadlinePrefix(status) + ".",
    analysis.summary.headline,
    criticalCount > 0
      ? `${criticalCount} critical issue(s) require attention before treating this design as prototype-ready.`
      : "",
    VERDICT_CLOSING,
  ]
    .filter(Boolean)
    .join(" ");

  return {
    executive_summary: executiveSummary,
    verdict: {
      status,
      headline: verdictHeadline,
      confidence: computeConfidence(analysis),
    },
    top_risks: topRisks,
    sections,
    wiring_recommendations: [...analysis.wiring.recommendations],
    layout_recommendations: layoutRecommendations(project, analysis),
    missing_information: buildMissingInformation(analysis),
    assumptions: [
      "Battery runtime uses ~85% round-trip efficiency (rules engine default).",
      "Thermal risk uses simplified wattage heuristics, not CFD.",
      "Report generated from deterministic templates without external AI.",
    ],
    open_questions: buildOpenQuestions(analysis),
    disclaimer: verdictSummary,
  };
}
