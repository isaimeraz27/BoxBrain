import type { AnalysisResult, Project, Warning } from "./types";

/** Stable warning codes for rules engine and UI mapping */
export const WARNING_CODES = {
  BATTERY_RUNTIME_BELOW_DESIRED: "BATTERY_RUNTIME_BELOW_DESIRED",
  BATTERY_TEMP_MIN_TOO_HIGH: "BATTERY_TEMP_MIN_TOO_HIGH",
  THERMAL_SEALED_OUTDOOR_DIRECT_SUN: "THERMAL_SEALED_OUTDOOR_DIRECT_SUN",
  VOLTAGE_12V_BATTERY_48V_POE_MISMATCH: "VOLTAGE_12V_BATTERY_48V_POE_MISMATCH",
  POE_BUDGET_CLOSE: "POE_BUDGET_CLOSE",
  POWER_ARCHITECTURE_UNCLEAR: "POWER_ARCHITECTURE_UNCLEAR",
  SURGE_PROTECTION_GROUNDING_NEEDED: "SURGE_PROTECTION_GROUNDING_NEEDED",
} as const;

export type WarningCode = (typeof WARNING_CODES)[keyof typeof WARNING_CODES];

function warn(
  code: WarningCode,
  severity: Warning["severity"],
  title: string,
  message: string,
  affected_components?: string[]
): Warning {
  return { code, severity, title, message, affected_components };
}

/**
 * Stub rules engine: returns deterministic demo analysis for the LPR pedestal seed.
 * TODO: Replace with real calculations from src/rules (Person 2).
 */
export function analyzeProject(_project: Project): AnalysisResult {
  const desiredRuntime = 4;

  const batteryRuntimeWarning = warn(
    WARNING_CODES.BATTERY_RUNTIME_BELOW_DESIRED,
    "critical",
    "Battery runtime below desired backup",
    `Estimated ~1.4 h at typical load (120 Wh ÷ ~72 W × 0.85 efficiency) is well below the ${desiredRuntime}-hour backup target.`,
    ["battery"]
  );

  const batteryTempWarning = warn(
    WARNING_CODES.BATTERY_TEMP_MIN_TOO_HIGH,
    "critical",
    "Battery not rated for minimum ambient",
    "Backup battery minimum operating temperature is 0°C; project minimum is -10°C. Cold-weather operation needs a battery rated for sub-zero ambient or heated enclosure.",
    ["battery"]
  );

  const thermalWarning = warn(
    WARNING_CODES.THERMAL_SEALED_OUTDOOR_DIRECT_SUN,
    "critical",
    "Thermal risk in sealed outdoor enclosure",
    "Sealed enclosure with no fan/vents, direct sun exposure, and ~72 W typical internal heat load creates high risk of overheating. Add ventilation, active cooling, or validate with thermal testing.",
    []
  );

  const voltageWarning = warn(
    WARNING_CODES.VOLTAGE_12V_BATTERY_48V_POE_MISMATCH,
    "critical",
    "12 V battery vs 48 V PoE switch input",
    "PoE switch expects ~48–56 V DC while backup battery is 12 V nominal. A verified DC-DC boost, UPS, or 48 V battery architecture is required—do not assume direct connection.",
    ["battery", "poe-switch"]
  );

  const poeCloseWarning = warn(
    WARNING_CODES.POE_BUDGET_CLOSE,
    "warning",
    "PoE budget close at maximum camera draw",
    "Two cameras at 25 W max (50 W) on a 60 W PoE budget leaves ~10 W headroom. IR/night mode may increase draw; monitor actual consumption in field test.",
    ["lpr-camera", "poe-switch"]
  );

  const powerArchWarning = warn(
    WARNING_CODES.POWER_ARCHITECTURE_UNCLEAR,
    "warning",
    "Power architecture needs clarification",
    "Document AC input → 48 V rail → 12 V loads (Jetson, router), PoE path, and backup failover. Specify DC-DC converters, fusing, and which rail the battery feeds during outage.",
    ["power-supply", "battery", "poe-switch"]
  );

  const surgeWarning = warn(
    WARNING_CODES.SURGE_PROTECTION_GROUNDING_NEEDED,
    "warning",
    "Outdoor surge protection and grounding",
    "Add surge protection on outdoor Ethernet/camera runs, proper grounding/bonding, cable glands, and strain relief. Review with a qualified installer before deployment.",
    []
  );

  const allWarnings: Warning[] = [
    batteryRuntimeWarning,
    batteryTempWarning,
    thermalWarning,
    voltageWarning,
    poeCloseWarning,
    powerArchWarning,
    surgeWarning,
  ];

  const wiringRecommendations = [
    "Place battery and 48 V power supply in the bottom zone for stability and service access.",
    "Separate power wiring from Ethernet/data runs where practical.",
    "Leave service clearance (~50 mm) around Jetson and router ports.",
    "Use cable glands for external camera and network entry.",
    "Fuse or breaker the battery output; label 12 V and 48 V rails clearly.",
    "Add verified DC-DC conversion between 12 V backup and 48 V PoE switch input.",
  ];

  const wiringMissing = [
    "DC-DC boost or UPS path from 12 V battery to 48 V PoE rail",
    "Surge protectors on outdoor camera/Ethernet runs",
    "Documented grounding/bonding strategy",
    "Failover behavior during AC loss (which loads stay powered)",
  ];

  return {
    buildability_score: 54,
    summary: {
      status: "high_risk",
      headline:
        "Prototypeable with changes: battery runtime, cold-weather battery rating, thermal design, and 12 V→48 V power architecture need attention.",
    },
    power: {
      total_typical_w: 72,
      total_max_w: 150,
      warnings: [voltageWarning, powerArchWarning],
    },
    poe: {
      required_poe_w: 50,
      available_poe_w: 60,
      port_count_required: 2,
      port_count_available: 4,
      warnings: [poeCloseWarning],
    },
    battery: {
      capacity_wh: 120,
      estimated_runtime_hours_typical: 1.42,
      estimated_runtime_hours_max: 0.68,
      desired_runtime_hours: desiredRuntime,
      warnings: [batteryRuntimeWarning, batteryTempWarning],
    },
    physical_fit: {
      enclosure_volume_cm3: 60000,
      component_volume_cm3: 31200,
      utilization_percent: 52,
      warnings: [],
    },
    environment: {
      min_component_temp_c: -40,
      max_component_temp_c: 80,
      project_min_temp_c: -10,
      project_max_temp_c: 45,
      warnings: [batteryTempWarning],
    },
    thermal: {
      estimated_heat_load_w: 72,
      risk: "high",
      warnings: [thermalWarning],
    },
    wiring: {
      recommendations: wiringRecommendations,
      missing_items: wiringMissing,
    },
    layout: {
      zones: [
        {
          name: "Bottom — power",
          x: 0,
          y: 0.7,
          width: 1,
          height: 0.3,
          components: ["battery", "power-supply"],
          notes: ["Heavy items low; fuse access"],
        },
        {
          name: "Middle — compute & network",
          x: 0.05,
          y: 0.35,
          width: 0.9,
          height: 0.35,
          components: ["jetson", "router"],
          notes: ["Service clearance on ports"],
        },
        {
          name: "Side — PoE & cabling",
          x: 0.65,
          y: 0.35,
          width: 0.3,
          height: 0.35,
          components: ["poe-switch"],
          notes: ["Cable management to top entry"],
        },
        {
          name: "Top edge — external entry",
          x: 0.1,
          y: 0,
          width: 0.8,
          height: 0.1,
          components: ["lpr-camera"],
          notes: ["Camera/network glands; not inside enclosure volume"],
        },
      ],
    },
    all_warnings: allWarnings,
  };
}

/** Validates minimal project shape before analyze (expand with Zod later). */
export function validateAnalyzeRequest(
  body: unknown
): { ok: true; project: Project } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object" };
  }
  const record = body as Record<string, unknown>;
  const project = "project" in record ? record.project : body;
  if (!project || typeof project !== "object") {
    return { ok: false, error: "Missing project payload" };
  }
  const p = project as Project;
  if (!p.id || !p.name) {
    return { ok: false, error: "Project must include id and name" };
  }
  if (!Array.isArray(p.components)) {
    return { ok: false, error: "Project must include components array" };
  }
  return { ok: true, project: p };
}

export function handleAnalyze(body: unknown): AnalysisResult {
  const validated = validateAnalyzeRequest(body);
  if (!validated.ok) {
    throw new AnalyzeValidationError(validated.error);
  }
  return analyzeProject(validated.project);
}

export class AnalyzeValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "AnalyzeValidationError";
  }
}
