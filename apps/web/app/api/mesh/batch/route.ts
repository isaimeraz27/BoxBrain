import { generateMeshesForComponents } from "@boxbrain/extract";
import type { Component } from "@boxbrain/core";

export const maxDuration = 360;

/**
 * POST /api/mesh/batch — image-to-3D for each component (Meshy when configured).
 * Body: { components: Component[] }
 */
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

  if (!body || typeof body !== "object") {
    return Response.json({ error: "invalid_body" }, { status: 400 });
  }

  const record = body as Record<string, unknown>;
  if (!Array.isArray(record.components)) {
    return Response.json({ error: "components array required" }, { status: 400 });
  }

  const components = record.components as Component[];
  if (components.length === 0) {
    return Response.json({ error: "No components" }, { status: 400 });
  }
  if (components.length > 6) {
    return Response.json({ error: "Maximum 6 components per mesh batch" }, { status: 400 });
  }

  try {
    const { components: updated, results } =
      await generateMeshesForComponents(components);
    return Response.json({ components: updated, results });
  } catch (err) {
    console.error("[api/mesh/batch]", err);
    return Response.json(
      {
        error: "mesh_batch_failed",
        message: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
