import { z } from "zod";

/** Shared enums for OpenAI structured output and runtime validation */

export const buildabilityStatusSchema = z.enum([
  "good",
  "caution",
  "high_risk",
  "not_recommended",
]);

export const verdictConfidenceSchema = z.enum(["high", "medium", "low"]);

export const reportSectionSchema = z.object({
  title: z.string().describe("Section heading shown in the design review"),
  summary: z
    .string()
    .describe("Short narrative summary for this analysis area"),
  key_findings: z
    .array(z.string())
    .describe("Bullet-style findings; cite deterministic numbers where applicable"),
  calculated_facts: z
    .array(z.string())
    .optional()
    .describe(
      "Facts copied from rules-engine results only — do not invent values"
    ),
  recommendations: z
    .array(z.string())
    .optional()
    .describe("Practical next steps; label assumptions when data is missing"),
});

export const topRiskSchema = z.object({
  rank: z.number().int().min(1).describe("Priority rank, 1 = highest"),
  title: z.string().describe("Short risk title for integrators"),
  explanation: z
    .string()
    .describe("Plain-language explanation tied to analysis warnings"),
  warning_codes: z
    .array(z.string())
    .describe("Warning codes from the deterministic rules engine"),
  affected_components: z
    .array(z.string())
    .optional()
    .describe("Component ids from the project bill of materials"),
});

export const aiReportVerdictSchema = z.object({
  status: buildabilityStatusSchema.describe(
    "Must align with rules-engine buildability status unless explicitly justified"
  ),
  headline: z.string().describe("One-line verdict for dashboard display"),
  confidence: verdictConfidenceSchema.describe(
    "How confident the narrative is given available specs and analysis coverage"
  ),
});

export const aiReportSectionsSchema = z.object({
  compatibility: reportSectionSchema.describe(
    "Overall compatibility, voltage rails, and physical fit narrative"
  ),
  power: reportSectionSchema.describe("DC/AC power budget and supply architecture"),
  poe: reportSectionSchema.describe("PoE switch budget, ports, and camera load"),
  battery: reportSectionSchema.describe("Backup runtime and battery environment fit"),
  thermal: reportSectionSchema.describe("Heat load and enclosure cooling risks"),
  environment: reportSectionSchema.describe(
    "Operating temperature, outdoor exposure, and ingress considerations"
  ),
});

export const aiReportSchema = z.object({
  executive_summary: z
    .string()
    .describe(
      "2–4 sentences: buildability overview for a hardware integrator audience"
    ),
  verdict: aiReportVerdictSchema,
  top_risks: z
    .array(topRiskSchema)
    .min(1)
    .max(10)
    .describe("Ranked risks derived from deterministic warnings"),
  sections: aiReportSectionsSchema,
  wiring_recommendations: z
    .array(z.string())
    .describe(
      "Practical wiring, fusing, grounding, and cable-entry guidance"
    ),
  layout_recommendations: z
    .array(z.string())
    .describe("Zone placement, airflow, and service-clearance guidance"),
  missing_information: z
    .array(z.string())
    .describe("Specs or details not present in the component list"),
  assumptions: z
    .array(z.string())
    .describe("Explicit assumptions the narrative relies on"),
  open_questions: z
    .array(z.string())
    .describe("Questions for the user or qualified reviewer before build"),
  disclaimer: z
    .string()
    .describe(
      "Preliminary design-review disclaimer — not certification or final approval"
    ),
});

export type AIReportInput = z.input<typeof aiReportSchema>;
export type AIReportOutput = z.output<typeof aiReportSchema>;

/** Validate AI response JSON; throws ZodError on mismatch */
export function parseAIReport(data: unknown): AIReportOutput {
  return aiReportSchema.parse(data);
}

/** Safe parse for API routes */
export function safeParseAIReport(data: unknown) {
  return aiReportSchema.safeParse(data);
}

/**
 * JSON Schema compatible object for OpenAI `response_format: { type: "json_schema" }`.
 * Pass to APIs that accept a schema derived from Zod (e.g. zod-to-json-schema) or use
 * `aiReportSchema` with your SDK's structured-output helper.
 */
export const AI_REPORT_SCHEMA_NAME = "boxbrain_ai_report";
