import { z } from "zod";

export const WarningSeveritySchema = z.enum(["info", "warning", "critical"]);

export const WarningSchema = z.object({
  code: z.string(),
  severity: WarningSeveritySchema,
  title: z.string(),
  message: z.string(),
  affected_components: z.array(z.string()).optional(),
});

export const LayoutZoneSchema = z.object({
  name: z.string(),
  x: z.number(),
  y: z.number(),
  width: z.number(),
  height: z.number(),
  components: z.array(z.string()),
  notes: z.array(z.string()).optional(),
});

export const SummaryStatusSchema = z.enum([
  "good",
  "caution",
  "high_risk",
  "not_recommended",
]);

export const AnalysisResultSchema = z.object({
  buildability_score: z.number(),
  summary: z.object({
    status: SummaryStatusSchema,
    headline: z.string(),
  }),
  power: z.object({
    total_typical_w: z.number(),
    total_max_w: z.number(),
    warnings: z.array(WarningSchema),
  }),
  poe: z.object({
    required_poe_w: z.number(),
    available_poe_w: z.number(),
    port_count_required: z.number(),
    port_count_available: z.number(),
    warnings: z.array(WarningSchema),
  }),
  battery: z.object({
    capacity_wh: z.number(),
    estimated_runtime_hours_typical: z.number(),
    estimated_runtime_hours_max: z.number(),
    desired_runtime_hours: z.number().optional(),
    warnings: z.array(WarningSchema),
  }),
  physical_fit: z.object({
    enclosure_volume_cm3: z.number(),
    component_volume_cm3: z.number(),
    utilization_percent: z.number(),
    warnings: z.array(WarningSchema),
  }),
  environment: z.object({
    min_component_temp_c: z.number(),
    max_component_temp_c: z.number(),
    project_min_temp_c: z.number(),
    project_max_temp_c: z.number(),
    warnings: z.array(WarningSchema),
  }),
  thermal: z.object({
    estimated_heat_load_w: z.number(),
    risk: z.enum(["low", "medium", "high"]),
    warnings: z.array(WarningSchema),
  }),
  wiring: z.object({
    recommendations: z.array(z.string()),
    missing_items: z.string().array(),
  }),
  layout: z.object({
    zones: z.array(LayoutZoneSchema),
  }),
  all_warnings: z.array(WarningSchema),
});

export type Warning = z.infer<typeof WarningSchema>;
export type LayoutZone = z.infer<typeof LayoutZoneSchema>;
export type AnalysisResult = z.infer<typeof AnalysisResultSchema>;
export type SummaryStatus = z.infer<typeof SummaryStatusSchema>;
