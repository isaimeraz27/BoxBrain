import type { AnalysisResult, Warning } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import { WARNING_CODES } from "../warnings/codes.js";
import {
  componentVolumeMm3,
  enclosureVolumeMm3,
  mm3ToCm3,
} from "./helpers.js";

const VOLUME_DISCLAIMER =
  "Volume utilization is a rough estimate only; it does not guarantee physical fit, clearance for wiring, or service access. Validate with detailed CAD or physical mock-up.";

export function analyzePhysicalFit(project: Project): {
  section: Partial<AnalysisResult["physical_fit"]>;
  warnings: Warning[];
} {
  const enclosureMm3 = enclosureVolumeMm3(project);
  const componentMm3 = project.components.reduce(
    (sum, c) => sum + componentVolumeMm3(c),
    0,
  );

  const utilization_percent =
    enclosureMm3 > 0 ? (componentMm3 / enclosureMm3) * 100 : 0;

  const warnings: Warning[] = [];

  if (utilization_percent > 70) {
    warnings.push({
      code: WARNING_CODES.PHYSICAL_UTILIZATION_NOT_RECOMMENDED,
      severity: "critical",
      title: "Enclosure volume critically tight",
      message: `Component volume is ${utilization_percent.toFixed(1)}% of enclosure volume (above 70%). Not recommended without detailed CAD. ${VOLUME_DISCLAIMER}`,
    });
  } else if (utilization_percent > 55) {
    warnings.push({
      code: WARNING_CODES.PHYSICAL_UTILIZATION_HIGH,
      severity: "critical",
      title: "High enclosure volume utilization",
      message: `Component volume is ${utilization_percent.toFixed(1)}% of enclosure volume (above 55%). High risk for fit, wiring, and service access. ${VOLUME_DISCLAIMER}`,
    });
  } else if (utilization_percent >= 35) {
    warnings.push({
      code: WARNING_CODES.PHYSICAL_UTILIZATION_CAUTION,
      severity: "warning",
      title: "Moderate enclosure volume utilization",
      message: `Component volume is ${utilization_percent.toFixed(1)}% of enclosure volume (35–55%). Allow extra space for service clearance and wiring. ${VOLUME_DISCLAIMER}`,
    });
  }

  return {
    section: {
      enclosure_volume_cm3: mm3ToCm3(enclosureMm3),
      component_volume_cm3: mm3ToCm3(componentMm3),
      utilization_percent,
      warnings,
    },
    warnings,
  };
}
