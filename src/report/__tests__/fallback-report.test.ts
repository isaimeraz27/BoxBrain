import assert from "node:assert/strict";
import { generateFallbackReport } from "../fallback-report.js";
import { exportDesignPacket } from "../markdown-export.js";
import { scoreToVerdict, statusLabel } from "../verdict.js";
import { WARNING_CODES } from "../../warnings/codes.js";
import type { AnalysisResult, Project } from "../../types/index.js";

const demoProject: Project = {
  id: "demo-lpr-pedestal",
  name: "Outdoor LPR Pedestal",
  enclosure: {
    width_mm: 400,
    height_mm: 600,
    depth_mm: 250,
    material: "powder-coated steel",
    sealed: true,
    has_fan: false,
    has_vents: false,
  },
  environment: {
    location_type: "outdoor",
    min_temp_c: -10,
    max_temp_c: 45,
    sun_exposure: "direct",
    humidity: "high",
  },
  requirements: {
    desired_backup_runtime_hours: 4,
    service_clearance_mm: 50,
    preferred_mounting: ["DIN rail", "panel"],
  },
  components: [
    {
      id: "jetson",
      name: "NVIDIA Jetson Edge AI Computer",
      category: "compute",
      quantity: 1,
      dimensions_mm: { width: 100, height: 70, depth: 50 },
    },
    {
      id: "lpr-camera",
      name: "PoE LPR Camera",
      category: "camera",
      quantity: 2,
      dimensions_mm: { width: 95, height: 95, depth: 230 },
    },
    {
      id: "router",
      name: "Industrial LTE Router",
      category: "router",
      quantity: 1,
      dimensions_mm: { width: 115, height: 95, depth: 35 },
    },
    {
      id: "poe-switch",
      name: "4-Port Industrial PoE Switch",
      category: "switch",
      quantity: 1,
      dimensions_mm: { width: 145, height: 120, depth: 45 },
    },
    {
      id: "battery",
      name: "12V Backup Battery",
      category: "battery",
      quantity: 1,
      dimensions_mm: { width: 180, height: 165, depth: 75 },
    },
    {
      id: "power-supply",
      name: "48V DIN Rail Power Supply",
      category: "power_supply",
      quantity: 1,
      dimensions_mm: { width: 125, height: 125, depth: 65 },
    },
  ],
};

/** Representative rules-engine output using canonical warning codes. */
const demoAnalysis: AnalysisResult = {
  buildability_score: 49,
  summary: {
    status: "high_risk",
    headline:
      "Volume fit is plausible, but battery runtime, cold-weather battery rating, thermal buildup, and 12V/48V power architecture need resolution before build.",
  },
  power: {
    total_typical_w: 78,
    total_max_w: 165,
    warnings: [
      {
        code: WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
        severity: "critical",
        title: "12V battery cannot feed 48V PoE switch directly",
        message:
          "Backup battery is 12 V DC while the industrial PoE switch requires 48 V DC input; add a verified boost/converter or UPS architecture.",
        affected_components: ["battery", "poe-switch"],
      },
      {
        code: WARNING_CODES.POWER_ARCHITECTURE_INCOMPLETE,
        severity: "warning",
        title: "Power architecture needs clarification",
        message:
          "Document AC input, 48 V rail, 12 V rail, and any DC-DC converters between battery, Jetson, router, and switch.",
        affected_components: ["power-supply", "battery", "poe-switch", "jetson", "router"],
      },
    ],
  },
  poe: {
    required_poe_w: 50,
    available_poe_w: 60,
    port_count_required: 2,
    port_count_available: 4,
    warnings: [
      {
        code: WARNING_CODES.POE_BUDGET_TIGHT,
        severity: "warning",
        title: "PoE budget is tight at max camera draw",
        message:
          "Two cameras at 25 W each use most of the 60 W switch budget; IR/night mode may increase draw.",
        affected_components: ["lpr-camera", "poe-switch"],
      },
    ],
  },
  battery: {
    capacity_wh: 120,
    estimated_runtime_hours_typical: 1.3,
    estimated_runtime_hours_max: 0.62,
    desired_runtime_hours: 4,
    warnings: [
      {
        code: WARNING_CODES.BATTERY_RUNTIME_BELOW_DESIRED,
        severity: "warning",
        title: "Battery runtime below desired backup",
        message:
          "At typical load the pack covers roughly 1.3 h, well under the 4 h target.",
        affected_components: ["battery"],
      },
      {
        code: WARNING_CODES.BATTERY_COLD_TEMP_MISMATCH,
        severity: "critical",
        title: "Battery not rated for minimum ambient",
        message:
          "Battery minimum operating temperature is 0°C; project minimum is -10°C.",
        affected_components: ["battery"],
      },
    ],
  },
  physical_fit: {
    enclosure_volume_cm3: 60000,
    component_volume_cm3: 31200,
    utilization_percent: 52,
    warnings: [
      {
        code: WARNING_CODES.PHYSICAL_UTILIZATION_HIGH,
        severity: "warning",
        title: "Enclosure utilization is high",
        message: "Allow space for wiring bundles and service access.",
        affected_components: [],
      },
    ],
  },
  environment: {
    min_component_temp_c: 0,
    max_component_temp_c: 80,
    project_min_temp_c: -10,
    project_max_temp_c: 45,
    warnings: [
      {
        code: WARNING_CODES.BATTERY_COLD_TEMP_MISMATCH,
        severity: "critical",
        title: "Battery not rated for minimum ambient",
        message:
          "Battery minimum operating temperature is 0°C; project minimum is -10°C.",
        affected_components: ["battery"],
      },
    ],
  },
  thermal: {
    estimated_heat_load_w: 78,
    risk: "high",
    warnings: [
      {
        code: WARNING_CODES.THERMAL_HIGH_RISK_SEALED_OUTDOOR,
        severity: "critical",
        title: "Sealed outdoor enclosure thermal risk",
        message:
          "Direct sun and high humidity with no fan or vents increase overheating risk for edge compute.",
        affected_components: ["jetson"],
      },
    ],
  },
  wiring: {
    recommendations: [
      "Place battery and 48 V power supply in the bottom zone for stability and short DC runs.",
      "Separate PoE/data harnesses from high-current DC where practical.",
      "Add fused/breaker protection on battery output.",
      "Use labeled 12 V and 48 V rails.",
    ],
    missing_items: [
      "Surge protection for outdoor Ethernet/camera runs",
      "Grounding/bonding strategy for outdoor pedestal",
      "Cable gland and strain relief spec for camera entries",
      "Verified DC-DC boost or UPS path from 12 V battery to 48 V switch input",
    ],
  },
  layout: {
    zones: [
      {
        name: "Bottom zone",
        x: 0,
        y: 0,
        width: 400,
        height: 180,
        components: ["battery", "power-supply"],
        notes: ["Keep heavy items low"],
      },
      {
        name: "Middle zone",
        x: 0,
        y: 180,
        width: 400,
        height: 200,
        components: ["jetson", "router"],
        notes: ["Service clearance at ports"],
      },
      {
        name: "Side zone",
        x: 0,
        y: 380,
        width: 145,
        height: 120,
        components: ["poe-switch"],
        notes: ["Cable management"],
      },
    ],
  },
  all_warnings: [
    {
      code: WARNING_CODES.BATTERY_COLD_TEMP_MISMATCH,
      severity: "critical",
      title: "Battery not rated for minimum ambient",
      message:
        "Battery minimum operating temperature is 0°C; project minimum is -10°C.",
      affected_components: ["battery"],
    },
    {
      code: WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
      severity: "critical",
      title: "12V battery cannot feed 48V PoE switch directly",
      message:
        "Backup battery is 12 V DC while the industrial PoE switch requires 48 V DC input; add a verified boost/converter or UPS architecture.",
      affected_components: ["battery", "poe-switch"],
    },
    {
      code: WARNING_CODES.THERMAL_HIGH_RISK_SEALED_OUTDOOR,
      severity: "critical",
      title: "Sealed outdoor enclosure thermal risk",
      message:
        "Direct sun and high humidity with no fan or vents increase overheating risk for edge compute.",
      affected_components: ["jetson"],
    },
    {
      code: WARNING_CODES.BATTERY_RUNTIME_BELOW_DESIRED,
      severity: "warning",
      title: "Battery runtime below desired backup",
      message:
        "At typical load the pack covers roughly 1.3 h, well under the 4 h target.",
      affected_components: ["battery"],
    },
    {
      code: WARNING_CODES.POE_BUDGET_TIGHT,
      severity: "warning",
      title: "PoE budget is tight at max camera draw",
      message:
        "Two cameras at 25 W each use most of the 60 W switch budget; IR/night mode may increase draw.",
      affected_components: ["lpr-camera", "poe-switch"],
    },
    {
      code: WARNING_CODES.PHYSICAL_UTILIZATION_HIGH,
      severity: "warning",
      title: "Enclosure utilization is high",
      message: "Allow space for wiring bundles and service access.",
    },
    {
      code: WARNING_CODES.POWER_ARCHITECTURE_INCOMPLETE,
      severity: "warning",
      title: "Power architecture needs clarification",
      message:
        "Document AC input, 48 V rail, 12 V rail, and any DC-DC converters between battery, Jetson, router, and switch.",
    },
    {
      code: WARNING_CODES.OUTDOOR_SURGE_PROTECTION_NEEDED,
      severity: "warning",
      title: "Outdoor surge and grounding not specified",
      message:
        "Add surge protection and grounding plan for camera and network homeruns.",
    },
  ],
};

assert.equal(scoreToVerdict(90), "good");
assert.equal(scoreToVerdict(85), "good");
assert.equal(scoreToVerdict(84), "caution");
assert.equal(scoreToVerdict(65), "caution");
assert.equal(scoreToVerdict(64), "high_risk");
assert.equal(scoreToVerdict(40), "high_risk");
assert.equal(scoreToVerdict(39), "not_recommended");

const report = generateFallbackReport(demoProject, demoAnalysis);

assert.equal(report.verdict.status, "high_risk");
assert.equal(scoreToVerdict(demoAnalysis.buildability_score), report.verdict.status);
assert.ok(
  report.executive_summary.includes("Outdoor LPR Pedestal"),
  "executive summary references project name",
);
assert.ok(
  report.sections.battery.summary.includes("1.3") ||
    report.sections.battery.key_findings.some((f) => f.includes("1.3")),
  "battery section uses analysis runtime, not invented values",
);
assert.ok(
  report.sections.poe.calculated_facts?.some((f) => f.includes("50")) &&
    report.sections.poe.calculated_facts?.some((f) => f.includes("60")),
  "PoE section cites required/available watts from analysis",
);

const criticalCodes = new Set(
  demoAnalysis.all_warnings
    .filter((w) => w.severity === "critical")
    .map((w) => w.code),
);
for (const code of criticalCodes) {
  assert.ok(
    report.top_risks.some((r) => r.warning_codes.includes(code)),
    `top_risks includes critical code ${code}`,
  );
}

assert.ok(
  report.missing_information.some((m) => m.includes("Surge")),
  "missing_information includes wiring.missing_items",
);
assert.equal(report.wiring_recommendations.length, 4);
assert.ok(report.layout_recommendations.some((l) => l.includes("Bottom zone")));

assert.equal(report.verdict.headline, demoAnalysis.summary.headline);
assert.equal(report.verdict.confidence, "medium");

const markdown = exportDesignPacket(demoProject, demoAnalysis, report);
assert.ok(markdown.includes("# BoxBrain Design Review Packet"));
assert.ok(markdown.includes("Outdoor LPR Pedestal"));

console.log("fallback-report.test.ts: all assertions passed");
console.log("Demo headline:", report.verdict.headline);
