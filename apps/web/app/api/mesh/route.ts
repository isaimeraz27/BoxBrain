import {
  generateMeshFromImage,
  meshPipelineConfigFromEnv,
} from "@boxbrain/extract";

export const maxDuration = 360;

/**
 * POST /api/mesh — image-to-3D stub (GLB URL on Component.mesh_url).
 * Body: { product_image_url, dimensions_mm, component_id? }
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
  const product_image_url =
    typeof record.product_image_url === "string" ? record.product_image_url : "";
  const dimensions_mm = record.dimensions_mm;

  if (!product_image_url.startsWith("http")) {
    return Response.json(
      { error: "product_image_url must be an http(s) URL" },
      { status: 400 },
    );
  }

  if (
    !dimensions_mm ||
    typeof dimensions_mm !== "object" ||
    typeof (dimensions_mm as Record<string, unknown>).width !== "number" ||
    typeof (dimensions_mm as Record<string, unknown>).height !== "number" ||
    typeof (dimensions_mm as Record<string, unknown>).depth !== "number"
  ) {
    return Response.json(
      { error: "dimensions_mm { width, height, depth } required" },
      { status: 400 },
    );
  }

  const dims = dimensions_mm as { width: number; height: number; depth: number };
  const component_id =
    typeof record.component_id === "string" ? record.component_id : undefined;

  const result = await generateMeshFromImage(
    { product_image_url, dimensions_mm: dims, component_id },
    meshPipelineConfigFromEnv(),
  );

  return Response.json(result);
}
