/**
 * Backup fixture: outdoor LPR pedestal (dev, CI, emergency demo fallback).
 * Live product demo uses product links → POST /api/extract — see AI Hackathon Ideas.md.
 */
import type { Project } from "../schemas/project.js";
import { demoComponents } from "./demo-components.js";

const backupLprProjectBase = {
  id: "backup-lpr-pedestal",
  name: "Outdoor LPR Pedestal (backup fixture)",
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
    location_type: "outdoor" as const,
    min_temp_c: -10,
    max_temp_c: 45,
    sun_exposure: "direct" as const,
    humidity: "high" as const,
  },
  requirements: {
    desired_backup_runtime_hours: 4,
    service_clearance_mm: 50,
    preferred_mounting: ["DIN rail", "panel"],
  },
};

export function getBackupDemoProject(): Project {
  return {
    ...backupLprProjectBase,
    components: demoComponents.map((c) => ({ ...c })),
  };
}

/** @deprecated Use getBackupDemoProject — kept for tests */
export function getDemoProject(): Project {
  return getBackupDemoProject();
}
