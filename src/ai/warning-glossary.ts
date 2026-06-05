import {
  DEMO_EXPECTED_WARNING_CODES,
  type DemoExpectedWarningCode,
  WARNING_CODES,
} from "../warnings/codes.js";

/**
 * Human-readable descriptions for @boxbrain/core warning codes.
 * Used in Claude system prompt and UI tooltips.
 */
export const WARNING_GLOSSARY: Record<string, string> = {
  [WARNING_CODES.PHYSICAL_UTILIZATION_CAUTION]:
    "Enclosure volume utilization is in a caution band. Volume fit does not guarantee physical fit — allow service clearance and wiring space.",
  [WARNING_CODES.PHYSICAL_UTILIZATION_HIGH]:
    "Enclosure volume utilization is high. Detailed CAD or mock-up layout is recommended before committing to the enclosure size.",
  [WARNING_CODES.PHYSICAL_UTILIZATION_NOT_RECOMMENDED]:
    "Enclosure volume utilization is critically high; redesign enclosure size or reduce component count before build.",
  [WARNING_CODES.MISSING_POWER_SPEC]:
    "One or more components lack power draw data. Power and thermal conclusions are incomplete until specs are confirmed.",
  [WARNING_CODES.POWER_SUPPLY_UNDERSIZED]:
    "Total load may exceed available power supply output capacity.",
  [WARNING_CODES.VOLTAGE_RAIL_MISMATCH]:
    "A component's required input voltage does not match an available output rail (e.g. 12 V battery vs 48 V PoE switch). Document DC-DC conversion or alternate supplies.",
  [WARNING_CODES.MISSING_VOLTAGE_CONVERSION]:
    "Backup or secondary power path requires a documented DC-DC converter, UPS, or rail architecture between mismatched voltages.",
  [WARNING_CODES.POE_BUDGET_EXCEEDED]:
    "Required PoE power exceeds the switch's stated PoE budget.",
  [WARNING_CODES.POE_PORTS_EXCEEDED]:
    "The number of PoE devices exceeds available switch ports.",
  [WARNING_CODES.POE_SPEC_UNKNOWN]:
    "PoE draw or standard is unknown for one or more devices; budget check may be incomplete.",
  [WARNING_CODES.BATTERY_RUNTIME_BELOW_TARGET]:
    "Estimated battery runtime at typical or maximum load is below the project's desired backup hours.",
  [WARNING_CODES.BATTERY_TEMP_COLD]:
    "The backup battery's minimum rated operating temperature is above the project's minimum ambient.",
  [WARNING_CODES.BATTERY_SPEC_UNKNOWN]:
    "Battery capacity or output rating is missing; runtime estimates may be incomplete.",
  [WARNING_CODES.ENV_COLD_RISK]:
    "One or more components are not rated for the project's minimum ambient temperature.",
  [WARNING_CODES.ENV_HEAT_RISK]:
    "One or more components may not be rated for the project's maximum ambient or heat exposure.",
  [WARNING_CODES.ENV_OUTDOOR_SUN]:
    "Direct sun on an outdoor enclosure can raise internal temperatures above ambient assumptions.",
  [WARNING_CODES.THERMAL_HIGH_SEALED]:
    "Combined heat load and sealed enclosure create high overheating risk — plan vents, fan, or field thermal validation.",
  [WARNING_CODES.THERMAL_MEDIUM]:
    "Moderate thermal risk from internal heat load and enclosure configuration.",
  [WARNING_CODES.MISSING_SPEC]:
    "Required specification data is missing from the component list.",
};

export { DEMO_EXPECTED_WARNING_CODES, type DemoExpectedWarningCode };

export function getWarningDescription(code: string): string | undefined {
  return WARNING_GLOSSARY[code];
}

export function formatWarningGlossaryForPrompt(
  codes: readonly string[] = DEMO_EXPECTED_WARNING_CODES,
): string {
  return codes
    .map((code) => `- ${code}: ${WARNING_GLOSSARY[code] ?? "(no description)"}`)
    .join("\n");
}
