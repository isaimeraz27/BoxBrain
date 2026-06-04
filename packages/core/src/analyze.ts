import type { Project } from "./schemas/project.js";
import type { AnalysisResult, Warning } from "./schemas/analysis.js";
import { WARNING_CODES } from "./warnings/codes.js";
import { analyzePhysicalFit } from "./rules/physical-fit.js";
import { analyzePower } from "./rules/power.js";
import { analyzePoe } from "./rules/poe.js";
import { analyzeBattery } from "./rules/battery.js";
import { analyzeEnvironment } from "./rules/environment.js";
import { analyzeThermal } from "./rules/thermal.js";
import { analyzeWiring } from "./rules/wiring.js";
import { analyzeLayout } from "./rules/layout.js";
import { analyzeBuildabilityScore } from "./rules/buildability-score.js";

function mergeWarnings(...groups: Warning[][]): Warning[] {
  const seen = new Set<string>();
  const merged: Warning[] = [];

  for (const group of groups) {
    for (const warning of group) {
      const key = `${warning.code}:${warning.title}:${warning.affected_components?.join(",") ?? ""}`;
      if (seen.has(key)) continue;
      seen.add(key);
      merged.push(warning);
    }
  }

  return merged;
}

export function analyze(project: Project): AnalysisResult {
  const physicalFit = analyzePhysicalFit(project);
  const power = analyzePower(project);
  const poe = analyzePoe(project);
  const battery = analyzeBattery(project);
  const environment = analyzeEnvironment(project);
  const thermal = analyzeThermal(project);
  const wiring = analyzeWiring(project);
  const layout = analyzeLayout(project);

  const all_warnings = mergeWarnings(
    physicalFit.warnings,
    power.warnings,
    poe.warnings,
    battery.warnings,
    environment.warnings,
    thermal.warnings,
  );

  const missing_spec_count = all_warnings.filter(
    (w) => w.code === WARNING_CODES.MISSING_SPEC,
  ).length;

  const score = analyzeBuildabilityScore(project, {
    warnings: all_warnings,
    utilization_percent: physicalFit.section.utilization_percent,
    required_poe_w: poe.section.required_poe_w,
    available_poe_w: poe.section.available_poe_w,
    desired_runtime_hours: battery.section.desired_runtime_hours,
    estimated_runtime_hours_typical:
      battery.section.estimated_runtime_hours_typical,
    thermal_risk: thermal.section.risk,
    missing_spec_count,
  });

  return {
    buildability_score: score.section.buildability_score,
    summary: score.section.summary,
    power: {
      total_typical_w: power.section.total_typical_w ?? 0,
      total_max_w: power.section.total_max_w ?? 0,
      warnings: power.warnings,
    },
    poe: {
      required_poe_w: poe.section.required_poe_w ?? 0,
      available_poe_w: poe.section.available_poe_w ?? 0,
      port_count_required: poe.section.port_count_required ?? 0,
      port_count_available: poe.section.port_count_available ?? 0,
      warnings: poe.warnings,
    },
    battery: {
      capacity_wh: battery.section.capacity_wh ?? 0,
      estimated_runtime_hours_typical:
        battery.section.estimated_runtime_hours_typical ?? 0,
      estimated_runtime_hours_max:
        battery.section.estimated_runtime_hours_max ?? 0,
      desired_runtime_hours: battery.section.desired_runtime_hours,
      warnings: battery.warnings,
    },
    physical_fit: {
      enclosure_volume_cm3: physicalFit.section.enclosure_volume_cm3 ?? 0,
      component_volume_cm3: physicalFit.section.component_volume_cm3 ?? 0,
      utilization_percent: physicalFit.section.utilization_percent ?? 0,
      warnings: physicalFit.warnings,
    },
    environment: {
      min_component_temp_c: environment.section.min_component_temp_c ?? 0,
      max_component_temp_c: environment.section.max_component_temp_c ?? 0,
      project_min_temp_c: environment.section.project_min_temp_c ?? 0,
      project_max_temp_c: environment.section.project_max_temp_c ?? 0,
      warnings: environment.warnings,
    },
    thermal: {
      estimated_heat_load_w: thermal.section.estimated_heat_load_w ?? 0,
      risk: thermal.section.risk ?? "low",
      warnings: thermal.warnings,
    },
    wiring: {
      recommendations: wiring.section.recommendations ?? [],
      missing_items: wiring.section.missing_items ?? [],
    },
    layout: {
      zones: layout.section.zones ?? [],
    },
    all_warnings,
  };
}
