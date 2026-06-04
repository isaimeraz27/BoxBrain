import type { AnalysisResult, Warning } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import { WARNING_CODES } from "../warnings/codes.js";

export function analyzePoe(project: Project): {
  section: Partial<AnalysisResult["poe"]>;
  warnings: Warning[];
} {
  const warnings: Warning[] = [];

  const poeDevices = project.components.filter(
    (c) => c.poe_required || c.poe_power_w != null || c.input_voltage?.type === "PoE",
  );

  const switches = project.components.filter((c) => c.category === "switch");

  const required_poe_w = poeDevices.reduce((sum, c) => {
    const perDevice = c.poe_power_w ?? c.max_power_w ?? c.typical_power_w ?? 0;
    return sum + perDevice * c.quantity;
  }, 0);

  const available_poe_w = switches.reduce(
    (sum, c) => sum + (c.poe_budget_w ?? 0) * c.quantity,
    0,
  );

  const port_count_required = poeDevices.reduce(
    (sum, c) => sum + c.quantity,
    0,
  );

  const port_count_available = switches.reduce(
    (sum, c) => sum + (c.port_count ?? 0) * c.quantity,
    0,
  );

  if (required_poe_w > available_poe_w && port_count_required > 0) {
    warnings.push({
      code: WARNING_CODES.POE_BUDGET_EXCEEDED,
      severity: "critical",
      title: "PoE budget exceeded",
      message: `Required PoE power (${required_poe_w.toFixed(1)} W) exceeds switch budget (${available_poe_w.toFixed(1)} W).`,
      affected_components: poeDevices.map((c) => c.id),
    });
  } else if (
    required_poe_w > 0 &&
    available_poe_w > 0 &&
    required_poe_w > available_poe_w * 0.85
  ) {
    warnings.push({
      code: WARNING_CODES.POE_BUDGET_EXCEEDED,
      severity: "warning",
      title: "PoE budget near limit",
      message: `Required PoE (${required_poe_w.toFixed(1)} W) is above 85% of switch budget (${available_poe_w.toFixed(1)} W). IR/night mode or future devices may exceed capacity.`,
      affected_components: poeDevices.map((c) => c.id),
    });
  }

  if (port_count_required > port_count_available && port_count_required > 0) {
    warnings.push({
      code: WARNING_CODES.POE_PORTS_EXCEEDED,
      severity: "critical",
      title: "Insufficient PoE ports",
      message: `${port_count_required} PoE device(s) need ports but only ${port_count_available} PoE port(s) available on switch(es).`,
      affected_components: [
        ...poeDevices.map((c) => c.id),
        ...switches.map((c) => c.id),
      ],
    });
  }

  const cameras = project.components.filter((c) => c.category === "camera");
  for (const cam of cameras) {
    const notes = cam.notes?.join(" ").toLowerCase() ?? "";
    const mentionsIr =
      notes.includes("ir") ||
      notes.includes("night") ||
      cam.poe_class != null;
    if (mentionsIr || cam.poe_required) {
      warnings.push({
        code: WARNING_CODES.POE_SPEC_UNKNOWN,
        severity: "info",
        title: "Camera IR/night power draw",
        message: `${cam.name}: IR or night mode may increase PoE draw above typical values. Size the PoE budget using max draw per camera.`,
        affected_components: [cam.id],
      });
    }
    if (!cam.poe_class && cam.poe_required) {
      warnings.push({
        code: WARNING_CODES.POE_SPEC_UNKNOWN,
        severity: "info",
        title: "PoE standard unknown",
        message: `${cam.name} requires PoE but PoE class/standard is not specified. Confirm 802.3af/at/bt compatibility with the switch.`,
        affected_components: [cam.id],
      });
    }
  }

  return {
    section: {
      required_poe_w,
      available_poe_w,
      port_count_required,
      port_count_available,
      warnings,
    },
    warnings,
  };
}
