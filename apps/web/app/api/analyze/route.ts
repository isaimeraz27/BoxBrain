import { analyze, ProjectSchema } from "@boxbrain/core";

// POST /api/analyze — deterministic rules engine. No AI, no API key needed.
// Body: { project: Project }  ->  { analysis: AnalysisResult }
export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: "invalid_json", message: "Request body must be JSON." },
      { status: 400 },
    );
  }

  const raw =
    body && typeof body === "object" && "project" in body
      ? (body as { project: unknown }).project
      : body;

  const parsed = ProjectSchema.safeParse(raw);
  if (!parsed.success) {
    return Response.json(
      {
        error: "validation_failed",
        details: parsed.error.issues.map((i) => ({
          path: i.path,
          message: i.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    const analysis = analyze(parsed.data);
    return Response.json({ analysis });
  } catch (err) {
    return Response.json(
      {
        error: "analyze_failed",
        message: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
