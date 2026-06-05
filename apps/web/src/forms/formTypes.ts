// Shared form contracts, derived from @boxbrain/core's Project + Component
// Zod schemas (see boxbrain-repo: packages/core/src/schemas). Forms start
// BLANK, so drafts allow undefined where the final schema requires numbers;
// a builder converts a draft to the strict payload on submit.

import type { ComponentCategory } from "../types";

export type LocationType =
  | "indoor"
  | "outdoor"
  | "vehicle"
  | "industrial"
  | "unknown";
export type SunExposure = "none" | "partial" | "direct" | "unknown";
export type Humidity = "low" | "medium" | "high" | "unknown";
export type VoltageType = "DC" | "AC" | "PoE" | "USB" | "unknown";
export type OutputVoltageType = "DC" | "AC" | "PoE" | "unknown";
export type Mounting =
  | "DIN rail"
  | "panel"
  | "wall"
  | "rack"
  | "adhesive"
  | "unknown";

export const CATEGORIES: ComponentCategory[] = [
  "compute",
  "camera",
  "router",
  "switch",
  "battery",
  "power_supply",
  "fan",
  "sensor",
  "relay",
  "enclosure",
  "other",
];

export const LOCATION_TYPES: LocationType[] = [
  "indoor",
  "outdoor",
  "vehicle",
  "industrial",
  "unknown",
];
export const SUN_EXPOSURES: SunExposure[] = [
  "none",
  "partial",
  "direct",
  "unknown",
];
export const HUMIDITY_LEVELS: Humidity[] = ["low", "medium", "high", "unknown"];
export const VOLTAGE_TYPES: VoltageType[] = [
  "DC",
  "AC",
  "PoE",
  "USB",
  "unknown",
];
export const MOUNTINGS: Mounting[] = [
  "DIN rail",
  "panel",
  "wall",
  "rack",
  "adhesive",
  "unknown",
];

// ---- Project constraints (the non-component part of Project) ----
// Numbers held as string in inputs; this draft uses number | undefined.
export type ProjectConstraintsDraft = {
  name: string;
  enclosure: {
    width_mm?: number;
    height_mm?: number;
    depth_mm?: number;
    material?: string;
    sealed?: boolean;
    has_fan?: boolean;
    has_vents?: boolean;
  };
  environment: {
    location_type: LocationType;
    min_temp_c?: number;
    max_temp_c?: number;
    sun_exposure?: SunExposure;
    humidity?: Humidity;
  };
  requirements: {
    desired_backup_runtime_hours?: number;
    service_clearance_mm?: number;
    preferred_mounting?: string[];
  };
};

// ---- Link input row (feeds POST /api/extract) ----
export type ComponentLinkDraft = {
  id: string;
  url: string;
  quantity: number;
  pastedSpecs?: string; // optional user-pasted specs / page text
};

// ---- Editable Component draft (bound to Component schema, blank-friendly) ----
export type ComponentDraft = {
  id: string;
  name: string;
  category: ComponentCategory;
  quantity: number;
  dimensions_mm: { width?: number; height?: number; depth?: number };
  weight_kg?: number;
  input_voltage?: {
    min_v?: number;
    max_v?: number;
    nominal_v?: number;
    type: VoltageType;
  };
  output_voltage?: { nominal_v?: number; type: OutputVoltageType };
  max_power_w?: number;
  output_power_w?: number;
  typical_power_w?: number;
  poe_required?: boolean;
  poe_class?: string;
  poe_power_w?: number;
  poe_budget_w?: number;
  port_count?: number;
  battery_capacity_wh?: number;
  operating_temp_c?: { min?: number; max?: number };
  ip_rating?: string;
  nema_rating?: string;
  mounting?: Mounting;
  ports?: string[];
  notes?: string[];
  source_url?: string;
  product_image_url?: string;
  mesh_url?: string;
  extraction_confidence?: "high" | "medium" | "low";
  extraction_fields_missing?: string[];
};

export function emptyConstraints(): ProjectConstraintsDraft {
  return {
    name: "",
    enclosure: {},
    environment: { location_type: "unknown" },
    requirements: {},
  };
}

export function emptyLink(id: string): ComponentLinkDraft {
  return { id, url: "", quantity: 1 };
}

export function emptyComponent(id: string): ComponentDraft {
  return {
    id,
    name: "",
    category: "other",
    quantity: 1,
    dimensions_mm: {},
  };
}
