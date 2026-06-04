import { WARNING_CODES } from "../warnings/codes.js";
import type { Warning } from "../types/analysis.js";

export type TemplateVars = Record<string, string | number | undefined>;

function fill(template: string, vars: TemplateVars): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const v = vars[key];
    return v === undefined ? `{${key}}` : String(v);
  });
}

/** Section prose templates keyed by canonical rules-engine warning codes. */
export const WARNING_TEMPLATES: Record<
  string,
  (w: Warning, vars: TemplateVars) => string
> = {
  [WARNING_CODES.BATTERY_RUNTIME_BELOW_DESIRED]: (w, v) =>
    fill(
      "Battery backup at typical load is estimated at {runtime_typical_h} h (max load {runtime_max_h} h), below the desired {desired_runtime_h} h. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.BATTERY_COLD_TEMP_MISMATCH]: (w, v) =>
    fill(
      "The backup battery minimum operating temperature ({battery_min_c}°C) exceeds the project minimum ambient ({project_min_c}°C). Cold-weather operation needs verification or a different battery chemistry/rating. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.VOLTAGE_RAIL_MISMATCH]: (w, v) =>
    fill(
      "Power rails do not align: {message} A verified DC-DC converter, UPS architecture, or battery system matched to the PoE switch input is required before build.",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.POWER_SUPPLY_UNDERSIZED]: (w, v) =>
    fill(
      "Total load ({total_max_w} W max) may exceed available supply capacity. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.MISSING_POWER_DATA]: (w) =>
    `Power budget is incomplete due to missing component data. ${w.message}`,

  [WARNING_CODES.POE_BUDGET_EXCEEDED]: (w, v) =>
    fill(
      "Required PoE draw ({required_poe_w} W) exceeds switch budget ({available_poe_w} W). {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.POE_PORTS_EXCEEDED]: (w, v) =>
    fill(
      "PoE device count ({port_count_required}) exceeds available switch ports ({port_count_available}). {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.POE_BUDGET_TIGHT]: (w, v) =>
    fill(
      "PoE budget is tight: {required_poe_w} W required vs {available_poe_w} W available. Night/IR modes may push cameras above typical draw—confirm headroom. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.PHYSICAL_UTILIZATION_HIGH]: (w, v) =>
    fill(
      "Enclosure volume utilization is {utilization_percent}%—tight for wiring, service access, and cable bend radius. Volume fit does not guarantee physical fit. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.PHYSICAL_UTILIZATION_CAUTION]: (w, v) =>
    fill(
      "Enclosure volume utilization is {utilization_percent}%—allow service clearance and wiring space. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.ENV_TEMP_MISMATCH]: (w, v) =>
    fill(
      "One or more components are not rated for the project ambient range ({project_min_c}°C to {project_max_c}°C). {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.ENV_HEAT_RISK]: (w) =>
    `Heat exposure risk for outdoor/direct-sun deployment. ${w.message}`,

  [WARNING_CODES.THERMAL_HIGH_RISK]: (w, v) =>
    fill(
      "Estimated heat load is {heat_load_w} W with thermal risk rated {thermal_risk}. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.THERMAL_HIGH_RISK_SEALED_OUTDOOR]: (w, v) =>
    fill(
      "Sealed outdoor enclosure with {heat_load_w} W typical load and {sun_exposure} sun exposure—passive cooling may be insufficient. Plan vents, fan, heat sinking, or climate-rated enclosure and validate with testing. {message}",
      { ...v, message: w.message },
    ),

  [WARNING_CODES.POWER_ARCHITECTURE_INCOMPLETE]: (w) =>
    `Power distribution architecture needs clarification. ${w.message}`,

  [WARNING_CODES.OUTDOOR_SURGE_PROTECTION_NEEDED]: (w) =>
    `Outdoor cable entry and protection: ${w.message}`,

  [WARNING_CODES.MISSING_SPEC]: (w) =>
    `Missing specification: ${w.message}`,
};

export const GENERIC_WARNING_TEMPLATE = (w: Warning): string =>
  `${w.title}. ${w.message}`;

export function renderWarningProse(
  warning: Warning,
  vars: TemplateVars,
): string {
  const fn = WARNING_TEMPLATES[warning.code];
  return fn ? fn(warning, vars) : GENERIC_WARNING_TEMPLATE(warning);
}

export const EXECUTIVE_INTRO: Record<string, string> = {
  good: "Deterministic checks indicate this assembly is likely feasible with the data provided.",
  caution:
    "Deterministic checks found issues that should be resolved or verified before procurement.",
  high_risk:
    "Deterministic checks found significant compatibility risks; prototype work may proceed only after addressing the items below.",
  not_recommended:
    "Deterministic checks indicate major blockers; redesign or component changes are advised before build.",
};

export const VERDICT_CLOSING =
  "This is preliminary design-review guidance only—not certified, production-ready, or a substitute for review by a qualified engineer or installer.";

export const SECTION_TITLES = {
  compatibility: "Compatibility & physical fit",
  power: "Power budget",
  poe: "PoE budget",
  battery: "Battery & runtime",
  physical: "Physical fit",
  environment: "Environment & temperature",
  thermal: "Thermal",
} as const;

export const SECTION_INTROS = {
  power: "Power budget (from rules engine):",
  poe: "PoE budget:",
  battery: "Battery / runtime:",
  physical: "Physical fit:",
  environment: "Environment / temperature:",
  thermal: "Thermal:",
} as const;
