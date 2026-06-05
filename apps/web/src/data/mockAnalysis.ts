import type { AnalysisResult, Warning } from "../types";

// Mock analysis output for the seed "Outdoor LPR Pedestal" project.
// Numbers derived from the seed components; warnings match the spec's
// "Expected demo warnings". Person 2's real engine will replace this,
// emitting the same AnalysisResult shape.

const warnings: Warning[] = [
  {
    code: "BATTERY_RUNTIME_SHORTFALL",
    severity: "critical",
    title: "Battery does not meet 4-hour backup target",
    message:
      "At typical load (72 W) the 120 Wh battery lasts ~1.4 h, far below the 4 h target. Needs a larger battery bank or lower standby load.",
    affected_components: ["battery"],
  },
  {
    code: "BATTERY_TEMP_RANGE",
    severity: "critical",
    title: "Battery rated colder than the environment minimum",
    message:
      "Battery operating range is 0–45 °C but the site goes to -10 °C. Below 0 °C charge/discharge is unsafe or impossible. Use a cold-rated battery or heated compartment.",
    affected_components: ["battery"],
  },
  {
    code: "POWER_RAIL_CONVERSION_MISSING",
    severity: "critical",
    title: "12 V battery cannot directly feed the 48 V PoE switch",
    message:
      "The PoE switch needs a 48 V rail; backup power is a 12 V battery. A verified DC-DC boost converter or a UPS/inverter architecture is required. Power architecture is currently incomplete.",
    affected_components: ["battery", "poe-switch", "power-supply"],
  },
  {
    code: "THERMAL_SEALED_OUTDOOR",
    severity: "warning",
    title: "Sealed outdoor enclosure with direct sun + 72 W heat load",
    message:
      "A sealed steel enclosure under direct sun has no path to shed ~72 W. High preliminary thermal risk. Add active cooling, vents, a heat exchanger, or a climate-rated enclosure. Validate with real thermal testing.",
    affected_components: ["jetson", "lpr-camera"],
  },
  {
    code: "POE_BUDGET_TIGHT",
    severity: "info",
    title: "PoE budget acceptable but tight",
    message:
      "Two cameras at 25 W max = 50 W against a 60 W switch budget. Acceptable, but IR/night mode draw leaves little headroom.",
    affected_components: ["poe-switch", "lpr-camera"],
  },
  {
    code: "POWER_ARCH_UNDEFINED",
    severity: "warning",
    title: "Power architecture needs clarification",
    message:
      "Design mixes AC input, a 48 V rail, and a 12 V rail. Confirm DC-DC conversion, fusing, and how the battery backs up each rail.",
    affected_components: ["power-supply", "battery"],
  },
  {
    code: "OUTDOOR_SURGE_GROUNDING",
    severity: "warning",
    title: "Outdoor Ethernet runs need surge protection + grounding",
    message:
      "External camera/network cabling needs surge protection, proper grounding/bonding, and sealed cable entry (glands).",
    affected_components: ["lpr-camera", "poe-switch"],
  },
];

export const mockAnalysis: AnalysisResult = {
  buildability_score: 52,
  summary: {
    status: "high_risk",
    headline: "High risk but prototypeable with changes",
  },
  power: {
    total_typical_w: 72,
    total_max_w: 150,
    warnings: warnings.filter((w) =>
      ["POWER_RAIL_CONVERSION_MISSING", "POWER_ARCH_UNDEFINED"].includes(w.code)
    ),
  },
  poe: {
    required_poe_w: 50,
    available_poe_w: 60,
    port_count_required: 2,
    port_count_available: 4,
    warnings: warnings.filter((w) => w.code === "POE_BUDGET_TIGHT"),
  },
  battery: {
    capacity_wh: 120,
    estimated_runtime_hours_typical: 1.4,
    estimated_runtime_hours_max: 0.7,
    desired_runtime_hours: 4,
    warnings: warnings.filter((w) =>
      ["BATTERY_RUNTIME_SHORTFALL", "BATTERY_TEMP_RANGE"].includes(w.code)
    ),
  },
  physical_fit: {
    enclosure_volume_cm3: 60000,
    component_volume_cm3: 8910,
    utilization_percent: 14.9,
    warnings: [],
  },
  environment: {
    min_component_temp_c: 0, // limiting cold floor (battery)
    max_component_temp_c: 45, // limiting heat ceiling (battery)
    project_min_temp_c: -10,
    project_max_temp_c: 45,
    warnings: warnings.filter((w) => w.code === "BATTERY_TEMP_RANGE"),
  },
  thermal: {
    estimated_heat_load_w: 72,
    risk: "high",
    warnings: warnings.filter((w) => w.code === "THERMAL_SEALED_OUTDOOR"),
  },
  wiring: {
    recommendations: [
      "Place battery and power supply low in the enclosure for stability and heat separation.",
      "Separate power wiring from data/Ethernet runs where practical.",
      "Leave service clearance around the Jetson and router port faces.",
      "Add cable glands for every external camera/network/power entry.",
      "Add surge protection on outdoor Ethernet/camera runs.",
      "Fuse or breaker the battery output.",
      "Label every DC voltage rail (12 V, 48 V).",
      "Confirm grounding/bonding strategy for the outdoor pedestal.",
      "Use strain relief on all external cables.",
      "Mount switch, router, and power supply on DIN rail.",
    ],
    missing_items: [
      "DC-DC converter / UPS topology between 12 V battery and 48 V rail",
      "Battery chemistry and low-temperature rating",
      "Fuse/breaker ratings per rail",
      "Grounding/bonding details",
      "Active cooling or thermal management plan",
    ],
  },
  layout: {
    // Coordinates are in a 0–100 normalized space; the diagram scales them.
    zones: [
      {
        name: "Cable Entry / Top",
        x: 0,
        y: 0,
        width: 100,
        height: 22,
        components: [],
        notes: ["External camera/network/power entry with sealed glands"],
      },
      {
        name: "Compute / Middle",
        x: 0,
        y: 24,
        width: 62,
        height: 38,
        components: ["jetson", "router"],
        notes: ["Leave service clearance at port faces"],
      },
      {
        name: "Switching / Side",
        x: 64,
        y: 24,
        width: 36,
        height: 38,
        components: ["poe-switch"],
        notes: ["Cable management lane"],
      },
      {
        name: "Power / Bottom",
        x: 0,
        y: 64,
        width: 100,
        height: 36,
        components: ["battery", "power-supply"],
        notes: ["Heaviest items low; fuse on battery output"],
      },
    ],
  },
  report: {
    executive_summary:
      "The selected components fit the enclosure by volume (~15% utilization) and the PoE budget is workable, but the design has three blocking risks: backup runtime, cold-weather battery operation, and thermal buildup in a sealed outdoor enclosure under direct sun. The power architecture is also incomplete — a 12 V battery cannot directly feed the 48 V PoE switch.",
    top_risks: [
      "Battery runtime (~1.4 h) is far below the 4 h target.",
      "Battery is not rated below 0 °C; site reaches -10 °C.",
      "Sealed outdoor enclosure + direct sun + ~72 W has no clear heat path.",
      "No defined 12 V → 48 V conversion for the PoE switch.",
    ],
    compatibility_analysis:
      "Power: 72 W typical / 150 W max. PoE: 50 W required vs 60 W available — acceptable but tight. Voltages span AC input, a 48 V rail, and a 12 V rail with no defined DC-DC path. Temperature: all electronics tolerate the range; the battery (0–45 °C) is the limiting component on the cold side.",
    wiring_recommendations: [
      "Add a verified DC-DC boost converter or UPS/inverter for the 48 V rail.",
      "Fuse the battery output and label all rails.",
      "Surge-protect and ground outdoor Ethernet runs.",
      "Use sealed cable glands and strain relief at every entry.",
    ],
    layout_recommendations: [
      "Battery and power supply low; compute mid; switch on the side with a cable lane.",
      "Preserve 50 mm service clearance at Jetson/router ports.",
      "Plan a bottom-to-top airflow path if active cooling is added.",
    ],
    missing_information: [
      "Battery chemistry and low-temperature spec",
      "DC-DC / UPS topology and ratings",
      "Fuse/breaker values per rail",
      "Thermal management plan and grounding details",
    ],
    final_verdict:
      "Preliminary verdict: High risk but prototypeable with changes. Address battery sizing, cold-rating, the 12 V→48 V conversion, and sealed-enclosure thermals before building. Not production-ready until thermal, power conversion, fusing, grounding, and cable-entry details are reviewed by a qualified engineer or installer.",
  },
  all_warnings: warnings,
};
