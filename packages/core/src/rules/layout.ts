import type { AnalysisResult, LayoutZone } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";

/** Layout coordinates are normalized 0–100 within the enclosure footprint (W×H). */
export function analyzeLayout(project: Project): {
  section: Partial<AnalysisResult["layout"]>;
  warnings: [];
} {
  const bottomIds = project.components
    .filter((c) => c.category === "battery" || c.category === "power_supply")
    .map((c) => c.id);

  const middleIds = project.components
    .filter((c) => c.category === "compute" || c.category === "router")
    .map((c) => c.id);

  const sideIds = project.components
    .filter((c) => c.category === "switch")
    .map((c) => c.id);

  const externalIds = project.components
    .filter((c) => c.category === "camera")
    .map((c) => c.id);

  const zones: LayoutZone[] = [
    {
      name: "Bottom zone",
      x: 5,
      y: 70,
      width: 90,
      height: 25,
      components: bottomIds,
      notes: ["Battery and power supply", "Keep heavy items low"],
    },
    {
      name: "Middle zone",
      x: 10,
      y: 35,
      width: 55,
      height: 30,
      components: middleIds,
      notes: ["Jetson, router", "Service clearance at front ports"],
    },
    {
      name: "Side zone",
      x: 68,
      y: 30,
      width: 27,
      height: 40,
      components: sideIds,
      notes: ["PoE switch and patch cable management"],
    },
    {
      name: "Top / cable entry",
      x: 15,
      y: 2,
      width: 70,
      height: 12,
      components: externalIds,
      notes: [
        "External camera and network cable entry",
        "Glands and strain relief",
      ],
    },
    {
      name: "Airflow path",
      x: 40,
      y: 15,
      width: 20,
      height: 55,
      components: [],
      notes: ["Conceptual bottom-to-top or side-to-side airflow"],
    },
  ];

  return {
    section: { zones },
    warnings: [],
  };
}
