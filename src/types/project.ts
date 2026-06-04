import type { Component } from "./component.js";

export type LocationType =
  | "indoor"
  | "outdoor"
  | "vehicle"
  | "industrial"
  | "unknown";

export type SunExposure = "none" | "partial" | "direct" | "unknown";

export type HumidityLevel = "low" | "medium" | "high" | "unknown";

export type Project = {
  id: string;
  name: string;
  enclosure: {
    width_mm: number;
    height_mm: number;
    depth_mm: number;
    material?: string;
    sealed?: boolean;
    has_fan?: boolean;
    has_vents?: boolean;
  };
  environment: {
    location_type: LocationType;
    min_temp_c: number;
    max_temp_c: number;
    sun_exposure?: SunExposure;
    humidity?: HumidityLevel;
  };
  requirements: {
    desired_backup_runtime_hours?: number;
    service_clearance_mm?: number;
    preferred_mounting?: string[];
  };
  components: Component[];
};
