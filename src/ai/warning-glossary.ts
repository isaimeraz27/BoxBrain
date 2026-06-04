/**
 * Human-readable descriptions for warning codes expected on the demo LPR pedestal seed.
 * The rules engine should emit these codes; the AI and UI use this glossary for consistency.
 */
export const WARNING_GLOSSARY: Record<string, string> = {
  BATTERY_RUNTIME_BELOW_DESIRED:
    "Estimated battery runtime at typical or maximum load is below the project's desired backup hours. Verify load assumptions, battery capacity (Wh), and efficiency derating.",
  BATTERY_COLD_TEMP_MISMATCH:
    "The backup battery's minimum rated operating temperature is above the project's minimum ambient. Cold-weather operation may reduce capacity or damage the battery without heating or a cold-rated pack.",
  THERMAL_HIGH_RISK_SEALED_OUTDOOR:
    "Combined heat load, sealed enclosure, outdoor placement, and/or direct sun exposure create elevated overheating risk. Passive sealing alone may be insufficient without vents, fan, heat sinking, or field thermal validation.",
  VOLTAGE_RAIL_MISMATCH:
    "A component's required input voltage does not match an available output rail (e.g. 12 V battery vs 48 V PoE switch input). Document DC-DC conversion, UPS/inverter architecture, or alternate supplies before build.",
  POE_BUDGET_TIGHT:
    "Required PoE power is within or near the switch's stated PoE budget. Night/IR modes or max-draw cameras may exceed headroom — confirm per-port and total budget with vendor data.",
  POE_BUDGET_OK:
    "PoE wattage and port count appear sufficient for the listed PoE devices at stated draw; still verify standards (802.3af/at/bt) and cable length derating.",
  POWER_ARCHITECTURE_INCOMPLETE:
    "AC input, 48 V distribution, 12 V loads, and backup paths are not fully defined in the BOM. Clarify rails, converters, fusing, and failover before ordering parts.",
  OUTDOOR_SURGE_PROTECTION_NEEDED:
    "Outdoor camera and network runs should use appropriate surge protection, bonding/grounding, and rated cable glands — not assumed by volume fit alone.",
  PHYSICAL_UTILIZATION_CAUTION:
    "Enclosure volume utilization is in a caution band. Volume fit does not guarantee physical fit — allow service clearance, bend radius, and DIN/panel mounting space.",
  PHYSICAL_UTILIZATION_HIGH:
    "Enclosure volume utilization is high. Detailed CAD or mock-up layout is recommended before committing to the enclosure size.",
  MISSING_POWER_DATA:
    "One or more components lack typical or maximum power draw. Power and thermal conclusions are incomplete until specs are confirmed.",
  MISSING_TEMP_DATA:
    "Operating temperature range is unknown for one or more components. Environment compatibility cannot be fully confirmed.",
  ENV_SUN_EXPOSURE_CAUTION:
    "Direct sun on an outdoor enclosure can raise internal temperatures above ambient assumptions. Derate or add thermal margin.",
};

/** Demo seed warnings the rules engine should surface for `demo-lpr-pedestal` */
export const DEMO_EXPECTED_WARNING_CODES = [
  "BATTERY_RUNTIME_BELOW_DESIRED",
  "BATTERY_COLD_TEMP_MISMATCH",
  "THERMAL_HIGH_RISK_SEALED_OUTDOOR",
  "VOLTAGE_RAIL_MISMATCH",
  "POE_BUDGET_TIGHT",
  "POWER_ARCHITECTURE_INCOMPLETE",
  "OUTDOOR_SURGE_PROTECTION_NEEDED",
] as const;

export type DemoExpectedWarningCode =
  (typeof DEMO_EXPECTED_WARNING_CODES)[number];

export function getWarningDescription(code: string): string | undefined {
  return WARNING_GLOSSARY[code];
}

export function formatWarningGlossaryForPrompt(
  codes: readonly string[] = DEMO_EXPECTED_WARNING_CODES
): string {
  return codes
    .map((code) => `- ${code}: ${WARNING_GLOSSARY[code] ?? "(no description)"}`)
    .join("\n");
}
