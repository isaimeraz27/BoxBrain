import { z } from "zod";

export const ComponentCategorySchema = z.enum([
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
]);

export const DimensionsMmSchema = z.object({
  width: z.number(),
  height: z.number(),
  depth: z.number(),
});

export const InputVoltageSchema = z.object({
  min_v: z.number(),
  max_v: z.number(),
  nominal_v: z.number().optional(),
  type: z.enum(["DC", "AC", "PoE", "USB", "unknown"]),
});

export const OutputVoltageSchema = z.object({
  nominal_v: z.number(),
  type: z.enum(["DC", "AC", "PoE", "unknown"]),
});

export const OperatingTempCSchema = z.object({
  min: z.number(),
  max: z.number(),
});

export const MountingSchema = z.enum([
  "DIN rail",
  "panel",
  "wall",
  "rack",
  "adhesive",
  "unknown",
]);

export const ComponentSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: ComponentCategorySchema,
  quantity: z.number(),
  dimensions_mm: DimensionsMmSchema,
  weight_kg: z.number().optional(),
  input_voltage: InputVoltageSchema.optional(),
  output_voltage: OutputVoltageSchema.optional(),
  max_power_w: z.number().optional(),
  /** Rated DC output capacity (W) for power supplies — not self-consumption. */
  output_power_w: z.number().optional(),
  typical_power_w: z.number().optional(),
  poe_required: z.boolean().optional(),
  poe_class: z.string().optional(),
  poe_power_w: z.number().optional(),
  poe_budget_w: z.number().optional(),
  port_count: z.number().optional(),
  battery_capacity_wh: z.number().optional(),
  operating_temp_c: OperatingTempCSchema.optional(),
  ip_rating: z.string().optional(),
  nema_rating: z.string().optional(),
  mounting: MountingSchema.optional(),
  ports: z.array(z.string()).optional(),
  notes: z.array(z.string()).optional(),
  source_url: z.string().optional(),
  /** Primary product photo from the source page (for 3D texture preview). */
  product_image_url: z.string().optional(),
  /** GLB mesh URL from image-to-3D pipeline (Replicate/Meshy/Tripo); optional. */
  mesh_url: z.string().optional(),
  extraction_confidence: z.enum(["high", "medium", "low"]).optional(),
  extraction_fields_missing: z.array(z.string()).optional(),
});

export type Component = z.infer<typeof ComponentSchema>;
