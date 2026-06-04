import { z } from "zod";

import { ComponentSchema } from "./component.js";

export const EnclosureSchema = z.object({
  width_mm: z.number(),
  height_mm: z.number(),
  depth_mm: z.number(),
  material: z.string().optional(),
  sealed: z.boolean().optional(),
  has_fan: z.boolean().optional(),
  has_vents: z.boolean().optional(),
});

export const EnvironmentSchema = z.object({
  location_type: z.enum([
    "indoor",
    "outdoor",
    "vehicle",
    "industrial",
    "unknown",
  ]),
  min_temp_c: z.number(),
  max_temp_c: z.number(),
  sun_exposure: z.enum(["none", "partial", "direct", "unknown"]).optional(),
  humidity: z.enum(["low", "medium", "high", "unknown"]).optional(),
});

export const RequirementsSchema = z.object({
  desired_backup_runtime_hours: z.number().optional(),
  service_clearance_mm: z.number().optional(),
  preferred_mounting: z.array(z.string()).optional(),
});

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string(),
  enclosure: EnclosureSchema,
  environment: EnvironmentSchema,
  requirements: RequirementsSchema,
  components: z.array(ComponentSchema),
});

export type Project = z.infer<typeof ProjectSchema>;
