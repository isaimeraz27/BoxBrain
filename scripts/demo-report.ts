#!/usr/bin/env npx tsx
/**
 * Demo: analyze seed project → Claude Opus report (or fallback without API key).
 *
 * Usage:
 *   cp .env.example .env   # add ANTHROPIC_API_KEY
 *   npm run demo:report
 */
import { analyzeProject } from "../src/api/analyze-handler.js";
import { generateReport } from "../src/api/report-handler.js";
import { isAnthropicConfigured } from "../src/ai/config.js";
import { exportDesignPacket } from "../src/report/markdown-export.js";
import type { Project } from "../src/types/index.js";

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
      typical_power_w: 25,
      max_power_w: 60,
    },
    {
      id: "lpr-camera",
      name: "PoE LPR Camera",
      category: "camera",
      quantity: 2,
      dimensions_mm: { width: 95, height: 95, depth: 230 },
      poe_required: true,
      poe_power_w: 25,
    },
    {
      id: "router",
      name: "Industrial LTE Router",
      category: "router",
      quantity: 1,
      dimensions_mm: { width: 115, height: 95, depth: 35 },
      typical_power_w: 8,
    },
    {
      id: "poe-switch",
      name: "4-Port Industrial PoE Switch",
      category: "switch",
      quantity: 1,
      dimensions_mm: { width: 145, height: 120, depth: 45 },
      poe_budget_w: 60,
      port_count: 4,
    },
    {
      id: "battery",
      name: "12V Backup Battery",
      category: "battery",
      quantity: 1,
      dimensions_mm: { width: 180, height: 165, depth: 75 },
      battery_capacity_wh: 120,
      operating_temp_c: { min: 0, max: 45 },
    },
    {
      id: "power-supply",
      name: "48V DIN Rail Power Supply",
      category: "power_supply",
      quantity: 1,
      dimensions_mm: { width: 125, height: 125, depth: 65 },
      output_voltage: { nominal_v: 48, type: "DC" },
    },
  ],
};

async function main() {
  console.log(
    isAnthropicConfigured()
      ? "Anthropic configured — calling Claude Opus for report"
      : "ANTHROPIC_API_KEY not set — using fallback template report",
  );

  const analysis = analyzeProject(demoProject);
  const { report, source } = await generateReport(demoProject, analysis);

  console.log("\n--- Report source:", source);
  console.log("Buildability score:", analysis.buildability_score);
  console.log("Verdict:", report.verdict.status, "—", report.verdict.headline);
  console.log("Top risks:", report.top_risks.length);
  console.log("\nExecutive summary:\n", report.executive_summary);

  const markdown = exportDesignPacket(demoProject, analysis, report);
  console.log("\nMarkdown packet length:", markdown.length, "chars");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
