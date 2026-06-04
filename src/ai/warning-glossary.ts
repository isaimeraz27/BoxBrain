import {
  DEMO_EXPECTED_WARNING_CODES,
  type DemoExpectedWarningCode,
  WARNING_CODES,
} from "../warnings/codes.js";

/**
 * Human-readable descriptions for warning codes.
 * The rules engine emits codes from `WARNING_CODES`; the AI and UI use this glossary.
 */
export const WARNING_GLOSSARY: Record<string, string> = {
  [WARNING_CODES.BATTERY_RUNTIME_BELOW_DESIRED]:
    "Estimated battery runtime at typical or maximum load is below the project's desired backup hours. Verify load assumptions, battery capacity (Wh), and efficiency derating.",
  [WARNING_CODES.BATTERY_COLD_TEMP_MISMATCH]:
    "The backup battery's minimum rated operating temperature is above the project's minimum ambient. Cold-weather operation may reduce capacity or damage the battery without heating or a cold-rated pack.",
  [WARNING_CODES.THERMAL_HIGH_RISK_SEALED_OUTDOOR]:
    "Combined heat load, sealed enclosure, outdoor placement, and/or direct sun exposure create elevated overheating risk. Passive sealing alone may be insufficient without vents, fan, heat sinking, or field thermal validation.",
  [WARNING_CODES.VOLTAGE_RAIL_MISMATCH]:
    "A component's required input voltage does not match an available output rail (e.g. 12 V battery vs 48 V PoE switch input). Document DC-DC conversion, UPS/inverter architecture, or alternate supplies before build.",
  [WARNING_CODES.POE_BUDGET_TIGHT]:
    "Required PoE power is within or near the switch's stated PoE budget. Night/IR modes or max-draw cameras may exceed headroom — confirm per-port and total budget with vendor data.",
  [WARNING_CODES.POE_BUDGET_OK]:
    "PoE wattage and port count appear sufficient for the listed PoE devices at stated draw; still verify standards (802.3af/at/bt) and cable length derating.",
  [WARNING_CODES.POE_BUDGET_EXCEEDED]:
    "Required PoE power exceeds the switch's stated PoE budget.",
  [WARNING_CODES.POE_PORTS_EXCEEDED]:
    "The number of PoE devices exceeds available switch ports.",
  [WARNING_CODES.POWER_ARCHITECTURE_INCOMPLETE]:
    "AC input, 48 V distribution, 12 V loads, and backup paths are not fully defined in the BOM. Clarify rails, converters, fusing, and failover before ordering parts.",
  [WARNING_CODES.OUTDOOR_SURGE_PROTECTION_NEEDED]:
    "Outdoor camera and network runs should use appropriate surge protection, bonding/grounding, and rated cable glands — not assumed by volume fit alone.",
  [WARNING_CODES.PHYSICAL_UTILIZATION_CAUTION]:
    "Enclosure volume utilization is in a caution band. Volume fit does not guarantee physical fit — allow service clearance, bend radius, and DIN/panel mounting space.",
  [WARNING_CODES.PHYSICAL_UTILIZATION_HIGH]:
    "Enclosure volume utilization is high. Detailed CAD or mock-up layout is recommended before committing to the enclosure size.",
  [WARNING_CODES.MISSING_POWER_DATA]:
    "One or more components lack typical or maximum power draw. Power and thermal conclusions are incomplete until specs are confirmed.",
  [WARNING_CODES.MISSING_TEMP_DATA]:
    "Operating temperature range is unknown for one or more components. Environment compatibility cannot be fully confirmed.",
  [WARNING_CODES.ENV_SUN_EXPOSURE_CAUTION]:
    "Direct sun on an outdoor enclosure can raise internal temperatures above ambient assumptions. Derate or add thermal margin.",
  [WARNING_CODES.ENV_TEMP_MISMATCH]:
    "One or more components are not rated for the project ambient temperature range.",
  [WARNING_CODES.ENV_HEAT_RISK]:
    "Heat exposure risk for outdoor or direct-sun deployment.",
  [WARNING_CODES.THERMAL_HIGH_RISK]:
    "Estimated internal heat load creates elevated thermal risk for the enclosure configuration.",
  [WARNING_CODES.POWER_SUPPLY_UNDERSIZED]:
    "Total load may exceed available power supply capacity.",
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
