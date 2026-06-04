import type { AnalysisResult, Warning } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import { WARNING_CODES } from "../warnings/codes.js";
import { hasDirectSun, isOutdoor } from "./helpers.js";

export function analyzeEnvironment(project: Project): {
  section: Partial<AnalysisResult["environment"]>;
  warnings: Warning[];
} {
  const warnings: Warning[] = [];
  const { min_temp_c: projectMin, max_temp_c: projectMax } =
    project.environment;

  const temps = project.components
    .map((c) => c.operating_temp_c)
    .filter((t): t is NonNullable<typeof t> => t != null);

  const min_component_temp_c =
    temps.length > 0 ? Math.min(...temps.map((t) => t.min)) : projectMin;
  const max_component_temp_c =
    temps.length > 0 ? Math.max(...temps.map((t) => t.max)) : projectMax;

  for (const c of project.components) {
    if (c.category === "enclosure" || c.category === "battery") {
      continue;
    }

    const temp = c.operating_temp_c;
    if (!temp) {
      if (
        c.category === "compute" ||
        c.category === "camera" ||
        c.category === "router"
      ) {
        warnings.push({
          code: WARNING_CODES.MISSING_SPEC,
          severity: "warning",
          title: "Operating temperature unknown",
          message: `${c.name} has no operating_temp_c. Environment compatibility cannot be confirmed.`,
          affected_components: [c.id],
        });
      }
      continue;
    }

    if (projectMin < temp.min) {
      warnings.push({
        code: WARNING_CODES.ENV_COLD_RISK,
        severity: projectMin < temp.min - 10 ? "critical" : "warning",
        title: "Cold environment risk",
        message: `${c.name} is rated to ${temp.min}°C minimum but project minimum ambient is ${projectMin}°C.`,
        affected_components: [c.id],
      });
    }

    if (projectMax > temp.max) {
      warnings.push({
        code: WARNING_CODES.ENV_HEAT_RISK,
        severity: projectMax > temp.max + 5 ? "critical" : "warning",
        title: "Heat environment risk",
        message: `${c.name} is rated to ${temp.max}°C maximum but project maximum ambient is ${projectMax}°C.`,
        affected_components: [c.id],
      });
    }
  }

  if (isOutdoor(project) && hasDirectSun(project)) {
    const severity =
      project.environment.max_temp_c >= 40 ? "warning" : "info";
    warnings.push({
      code: WARNING_CODES.ENV_OUTDOOR_SUN,
      severity,
      title: "Outdoor direct sun exposure",
      message:
        "Outdoor installation with direct sun can raise internal temperatures well above stated ambient max. Derate components, add ventilation or active cooling, and validate with field testing.",
    });
    if (project.environment.max_temp_c >= 40) {
      warnings.push({
        code: WARNING_CODES.ENV_HEAT_RISK,
        severity: "warning",
        title: "High ambient with direct sun",
        message: `Project maximum ambient (${projectMax}°C) combined with direct sun increases heat-stress risk on sealed or passively cooled enclosures.`,
      });
    }
  }

  const batteries = project.components.filter((c) => c.category === "battery");
  const electronics = project.components.filter(
    (c) => c.operating_temp_c && c.category !== "battery",
  );
  for (const b of batteries) {
    const bTemp = b.operating_temp_c;
    if (!bTemp) {
      continue;
    }
    const narrowerThan = electronics.filter((e) => {
      const t = e.operating_temp_c!;
      return bTemp.min > t.min || bTemp.max < t.max;
    });
    if (narrowerThan.length > 0) {
      warnings.push({
        code: WARNING_CODES.BATTERY_SPEC_UNKNOWN,
        severity: "info",
        title: "Battery temp range narrower than electronics",
        message: `${b.name} operating range (${bTemp.min}°C to ${bTemp.max}°C) is often narrower than other electronics. Verify battery chemistry for the full project temperature span.`,
        affected_components: [b.id],
      });
    }
  }

  return {
    section: {
      min_component_temp_c,
      max_component_temp_c,
      project_min_temp_c: projectMin,
      project_max_temp_c: projectMax,
      warnings,
    },
    warnings,
  };
}
