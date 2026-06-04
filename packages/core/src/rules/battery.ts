import type { AnalysisResult, Warning } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import { WARNING_CODES } from "../warnings/codes.js";
import { componentsByCategory, sumMaxPowerW, sumTypicalPowerW } from "./helpers.js";

const BATTERY_EFFICIENCY = 0.85;

export function analyzeBattery(project: Project): {
  section: Partial<AnalysisResult["battery"]>;
  warnings: Warning[];
} {
  const warnings: Warning[] = [];
  const batteries = componentsByCategory(project, "battery");

  const capacity_wh = batteries.reduce(
    (sum, b) => sum + (b.battery_capacity_wh ?? 0) * b.quantity,
    0,
  );

  const total_typical_w = sumTypicalPowerW(project.components);
  const total_max_w = sumMaxPowerW(project.components);

  const estimated_runtime_hours_typical =
    total_typical_w > 0 && capacity_wh > 0
      ? (capacity_wh / total_typical_w) * BATTERY_EFFICIENCY
      : 0;

  const estimated_runtime_hours_max =
    total_max_w > 0 && capacity_wh > 0
      ? (capacity_wh / total_max_w) * BATTERY_EFFICIENCY
      : 0;

  const desired_runtime_hours =
    project.requirements.desired_backup_runtime_hours;

  if (batteries.length === 0) {
    if (desired_runtime_hours != null && desired_runtime_hours > 0) {
      warnings.push({
        code: WARNING_CODES.BATTERY_SPEC_UNKNOWN,
        severity: "warning",
        title: "No battery in component list",
        message: `Desired backup runtime is ${desired_runtime_hours} h but no battery component is defined.`,
      });
    }
    return {
      section: {
        capacity_wh: 0,
        estimated_runtime_hours_typical: 0,
        estimated_runtime_hours_max: 0,
        desired_runtime_hours,
        warnings,
      },
      warnings,
    };
  }

  if (capacity_wh <= 0) {
    for (const b of batteries) {
      warnings.push({
        code: WARNING_CODES.BATTERY_SPEC_UNKNOWN,
        severity: "warning",
        title: "Battery capacity unknown",
        message: `${b.name} has no battery_capacity_wh. Runtime cannot be calculated reliably.`,
        affected_components: [b.id],
      });
    }
  }

  if (
    desired_runtime_hours != null &&
    desired_runtime_hours > 0 &&
    capacity_wh > 0 &&
    estimated_runtime_hours_typical < desired_runtime_hours
  ) {
    warnings.push({
      code: WARNING_CODES.BATTERY_RUNTIME_BELOW_TARGET,
      severity: "warning",
      title: "Battery runtime below target",
      message: `Estimated runtime at typical load (${estimated_runtime_hours_typical.toFixed(2)} h at ${(BATTERY_EFFICIENCY * 100).toFixed(0)}% efficiency) is below desired ${desired_runtime_hours} h backup. At max load: ${estimated_runtime_hours_max.toFixed(2)} h.`,
      affected_components: batteries.map((b) => b.id),
    });
  }

  const { min_temp_c: projectMin, max_temp_c: projectMax } =
    project.environment;

  for (const b of batteries) {
    const temp = b.operating_temp_c;
    if (!temp) {
      warnings.push({
        code: WARNING_CODES.BATTERY_SPEC_UNKNOWN,
        severity: "warning",
        title: "Battery temperature range unknown",
        message: `${b.name}: operating temperature is not specified. Cold-weather and heat derating cannot be verified.`,
        affected_components: [b.id],
      });
      continue;
    }

    if (projectMin < temp.min) {
      warnings.push({
        code: WARNING_CODES.BATTERY_TEMP_COLD,
        severity: "critical",
        title: "Battery cold-weather risk",
        message: `${b.name} is rated only down to ${temp.min}°C but project minimum ambient is ${projectMin}°C. Battery capacity and safety may be compromised in cold weather; consider cold-rated chemistry or heating.`,
        affected_components: [b.id],
      });
    }

    if (projectMax > temp.max) {
      warnings.push({
        code: WARNING_CODES.ENV_HEAT_RISK,
        severity: "warning",
        title: "Battery high-temperature risk",
        message: `${b.name} maximum operating temperature (${temp.max}°C) is below project maximum ambient (${projectMax}°C).`,
        affected_components: [b.id],
      });
    }
  }

  return {
    section: {
      capacity_wh,
      estimated_runtime_hours_typical,
      estimated_runtime_hours_max,
      desired_runtime_hours,
      warnings,
    },
    warnings,
  };
}
