import {
  analyze,
  ProjectSchema,
  type AnalysisResult,
  type Project,
} from "@boxbrain/core";

export { WARNING_CODES, type WarningCode } from "@boxbrain/core";

/** Validates project payload with @boxbrain/core Zod schema. */
export function validateAnalyzeRequest(
  body: unknown,
): { ok: true; project: Project } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object" };
  }
  const record = body as Record<string, unknown>;
  const raw = "project" in record ? record.project : body;
  const parsed = ProjectSchema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues
      .map((i) => `${i.path.join(".") || "project"}: ${i.message}`)
      .join("; ");
    return { ok: false, error: message };
  }
  return { ok: true, project: parsed.data };
}

/** Run deterministic rules engine from @boxbrain/core. */
export function analyzeProject(project: Project): AnalysisResult {
  return analyze(project);
}

export function handleAnalyze(body: unknown): AnalysisResult {
  const validated = validateAnalyzeRequest(body);
  if (!validated.ok) {
    throw new AnalyzeValidationError(validated.error);
  }
  return analyzeProject(validated.project);
}

export class AnalyzeValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "AnalyzeValidationError";
  }
}
