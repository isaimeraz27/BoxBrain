import type { AnalysisResult } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import { componentsByCategory, isOutdoor } from "./helpers.js";

export function analyzeWiring(project: Project): {
  section: Partial<AnalysisResult["wiring"]>;
  warnings: [];
} {
  const recommendations: string[] = [];
  const missing_items: string[] = [];

  const hasBattery = componentsByCategory(project, "battery").length > 0;
  const hasPsu = componentsByCategory(project, "power_supply").length > 0;
  const hasCompute = componentsByCategory(project, "compute").length > 0;
  const hasRouter = componentsByCategory(project, "router").length > 0;
  const hasSwitch = componentsByCategory(project, "switch").length > 0;
  const hasCamera = componentsByCategory(project, "camera").length > 0;
  const outdoor = isOutdoor(project);

  recommendations.push(
    "Place battery and power supply low in the enclosure for stability and shorter high-current runs.",
  );
  recommendations.push(
    "Separate power wiring from data/Ethernet runs where practical to reduce noise coupling.",
  );

  if (hasCompute || hasRouter) {
    recommendations.push(
      "Leave service clearance around Jetson/compute and router ports for field maintenance and SIM/antenna access.",
    );
  }

  if (hasSwitch) {
    recommendations.push(
      "Mount PoE switch on DIN rail or panel with slack for patch cables and cable management.",
    );
    const dinPreferred = project.requirements.preferred_mounting?.some((m) =>
      m.toLowerCase().includes("din"),
    );
    if (dinPreferred) {
      recommendations.push(
        "Use DIN rail mounting for switch, router, and power modules where supported.",
      );
    }
  }

  if (outdoor || hasCamera) {
    recommendations.push(
      "Add cable glands for external camera, network, and power entry points.",
    );
    recommendations.push(
      "Add surge protection on outdoor Ethernet and camera runs.",
    );
    missing_items.push("Outdoor-rated surge protection (Ethernet/camera)");
    missing_items.push("Cable glands for external penetrations");
  }

  if (hasBattery) {
    recommendations.push(
      "Fuse or breaker on battery output; verify conductor gauge for peak load.",
    );
    missing_items.push("Fuse/breaker on battery DC output");
  }

  recommendations.push("Label each DC voltage rail clearly at both ends.");
  recommendations.push(
    "Verify enclosure grounding/bonding strategy for outdoor and PoE systems.",
  );
  recommendations.push(
    "Use strain relief on all external cables entering the enclosure.",
  );

  if (hasPsu && hasBattery) {
    missing_items.push(
      "Documented power architecture (AC in, 48 V rail, 12 V rail, DC-DC converters)",
    );
  }

  if (outdoor) {
    missing_items.push("Grounding/bonding plan for outdoor pedestal");
  }

  return {
    section: {
      recommendations,
      missing_items: [...new Set(missing_items)],
    },
    warnings: [],
  };
}
