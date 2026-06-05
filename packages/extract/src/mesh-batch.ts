import type { Component } from "@boxbrain/core";
import {
  generateMeshFromImage,
  meshPipelineConfigFromEnv,
  type MeshPipelineResult,
} from "./mesh-pipeline.js";

export type MeshBatchItem = {
  component_id: string;
  result: MeshPipelineResult;
};

export async function generateMeshesForComponents(
  components: Component[],
): Promise<{ components: Component[]; results: MeshBatchItem[] }> {
  const config = meshPipelineConfigFromEnv();
  const results: MeshBatchItem[] = [];
  const updated = [...components];

  for (let i = 0; i < updated.length; i++) {
    const c = updated[i];
    const imageUrl = c.product_image_url;
    if (!imageUrl?.startsWith("http")) {
      results.push({
        component_id: c.id,
        result: {
          mesh_url: null,
          status: "skipped",
          message: "No product_image_url",
        },
      });
      continue;
    }

    const meshResult = await generateMeshFromImage(
      {
        product_image_url: imageUrl,
        dimensions_mm: c.dimensions_mm,
        component_id: c.id,
      },
      config,
    );

    results.push({ component_id: c.id, result: meshResult });

    if (meshResult.mesh_url) {
      updated[i] = { ...c, mesh_url: meshResult.mesh_url };
    }
  }

  return { components: updated, results };
}
