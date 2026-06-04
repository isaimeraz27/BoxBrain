import type { AnalysisResult, Warning } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import { WARNING_CODES } from "../warnings/codes.js";
import {
  hasDirectSun,
  isSealedOutdoor,
  sumTypicalPowerW,
} from "./helpers.js";

function heatRisk(
  heatLoadW: number,
  sealedOutdoor: boolean,
  directSun: boolean,
): "low" | "medium" | "high" {
  let risk: "low" | "medium" | "high";
  if (heatLoadW < 25) {
    risk = "low";
  } else if (heatLoadW <= 75) {
    risk = "medium";
  } else {
    risk = "high";
  }

  if (sealedOutdoor && heatLoadW > 50 && risk === "low") {
    risk = "medium";
  }
  if (sealedOutdoor && heatLoadW > 75) {
    risk = "high";
  }
  if (directSun && risk === "low" && heatLoadW >= 25) {
    risk = "medium";
  }
  if (directSun && risk === "medium" && heatLoadW >= 50) {
    risk = "high";
  }

  return risk;
}

export function analyzeThermal(project: Project): {
  section: Partial<AnalysisResult["thermal"]>;
  warnings: Warning[];
} {
  const warnings: Warning[] = [];
  const estimated_heat_load_w = sumTypicalPowerW(project.components);
  const sealedOutdoor = isSealedOutdoor(project);
  const directSun = hasDirectSun(project);
  const risk = heatRisk(estimated_heat_load_w, sealedOutdoor, directSun);

  const noCooling =
    project.enclosure.sealed === true &&
    project.enclosure.has_fan !== true &&
    project.enclosure.has_vents !== true;

  if (risk === "medium") {
    warnings.push({
      code: WARNING_CODES.THERMAL_MEDIUM,
      severity: "warning",
      title: "Moderate internal heat load",
      message: `Estimated heat load is ${estimated_heat_load_w.toFixed(1)} W (typical draw). Ensure adequate airflow, venting, or heat sinking; validate with real thermal testing.`,
    });
  }

  if (risk === "high" || (sealedOutdoor && estimated_heat_load_w > 50)) {
    const severity =
      sealedOutdoor && estimated_heat_load_w > 50 ? "critical" : "warning";
    warnings.push({
      code: WARNING_CODES.THERMAL_HIGH_SEALED,
      severity,
      title: sealedOutdoor
        ? "Thermal risk in sealed outdoor enclosure"
        : "High internal heat load",
      message: sealedOutdoor
        ? `Sealed outdoor enclosure with ~${estimated_heat_load_w.toFixed(1)} W typical heat load${directSun ? " and direct sun exposure" : ""}. Passive enclosure may trap heat—add fan, vents, heat sink, or a climate-rated enclosure.`
        : `Estimated heat load ${estimated_heat_load_w.toFixed(1)} W is high for confined spaces. Add active or passive cooling and validate thermally.`,
    });
  }

  if (noCooling && estimated_heat_load_w >= 25) {
    warnings.push({
      code: WARNING_CODES.THERMAL_MEDIUM,
      severity: directSun || sealedOutdoor ? "warning" : "info",
      title: "No active cooling or vents",
      message:
        "Enclosure is sealed without fan or vents. Consider bottom-to-top airflow path, vents, or a fan for sustained loads.",
    });
  }

  if (directSun && sealedOutdoor) {
    warnings.push({
      code: WARNING_CODES.ENV_OUTDOOR_SUN,
      severity: "warning",
      title: "Sun load on sealed enclosure",
      message:
        "Direct sun on a sealed outdoor box increases severity of thermal risk. Preliminary analysis only—confirm with measurement or simulation.",
    });
  }

  return {
    section: {
      estimated_heat_load_w,
      risk,
      warnings,
    },
    warnings,
  };
}
