/**
 * Image-to-3D mesh generation (GLB) for assembly preview.
 */
import {
  imageUrlToDataUri,
  meshyCreateImageTo3d,
  meshyPollImageTo3d,
} from "./meshy-client.js";

export type MeshPipelineInput = {
  product_image_url: string;
  dimensions_mm: { width: number; height: number; depth: number };
  component_id?: string;
};

export type MeshPipelineStatus = "skipped" | "pending" | "ready" | "error";

export type MeshPipelineResult = {
  mesh_url: string | null;
  status: MeshPipelineStatus;
  job_id?: string;
  message?: string;
};

export type MeshPipelineConfig = {
  apiKey?: string;
  enableGeneration?: boolean;
  /** meshy (default when key is msy_*) | replicate */
  provider?: string;
  replicateVersion?: string;
  fetchImpl?: typeof fetch;
};

function envFlag(name: string): boolean {
  const v = process.env[name];
  return v === "1" || v === "true" || v === "yes";
}

export function meshPipelineConfigFromEnv(): MeshPipelineConfig {
  const apiKey = process.env.MESH_API_KEY?.trim();
  let provider = process.env.MESH_PROVIDER?.trim().toLowerCase();
  if (!provider && apiKey?.startsWith("msy_")) {
    provider = "meshy";
  }
  if (!provider) provider = "meshy";

  return {
    apiKey,
    enableGeneration: envFlag("ENABLE_MESH_GENERATION"),
    provider,
    replicateVersion: process.env.MESH_REPLICATE_VERSION,
  };
}

export async function generateMeshFromImage(
  input: MeshPipelineInput,
  config: MeshPipelineConfig = meshPipelineConfigFromEnv(),
): Promise<MeshPipelineResult> {
  const fetchImpl = config.fetchImpl ?? fetch;

  if (!input.product_image_url?.startsWith("http")) {
    return {
      mesh_url: null,
      status: "skipped",
      message: "product_image_url must be an http(s) URL",
    };
  }

  if (!config.enableGeneration) {
    return {
      mesh_url: null,
      status: "skipped",
      message:
        "Mesh generation disabled. Set ENABLE_MESH_GENERATION=true in .env",
    };
  }

  if (!config.apiKey?.trim()) {
    return {
      mesh_url: null,
      status: "skipped",
      message: "MESH_API_KEY is not set",
    };
  }

  const provider = config.provider ?? "meshy";

  try {
    if (provider === "meshy") {
      return await generateMeshViaMeshy(input, config.apiKey, fetchImpl);
    }
    if (provider === "replicate") {
      return await generateMeshViaReplicate(input, config, fetchImpl);
    }
    return {
      mesh_url: null,
      status: "error",
      message: `Unknown MESH_PROVIDER: ${provider}`,
    };
  } catch (err) {
    return {
      mesh_url: null,
      status: "error",
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

async function generateMeshViaMeshy(
  input: MeshPipelineInput,
  apiKey: string,
  fetchImpl: typeof fetch,
): Promise<MeshPipelineResult> {
  const dataUri = await imageUrlToDataUri(input.product_image_url, fetchImpl);
  const taskId = await meshyCreateImageTo3d(apiKey, { image_url: dataUri }, fetchImpl);
  const task = await meshyPollImageTo3d(apiKey, taskId, { fetchImpl });
  const glb = task.model_urls?.glb;
  if (!glb) {
    return {
      mesh_url: null,
      status: "error",
      job_id: taskId,
      message: "Meshy succeeded but returned no GLB URL",
    };
  }
  return { mesh_url: glb, status: "ready", job_id: taskId };
}

async function generateMeshViaReplicate(
  input: MeshPipelineInput,
  config: MeshPipelineConfig,
  fetchImpl: typeof fetch,
): Promise<MeshPipelineResult> {
  const version = config.replicateVersion?.trim();
  if (!version || !config.apiKey) {
    return {
      mesh_url: null,
      status: "skipped",
      message: "MESH_REPLICATE_VERSION required for Replicate provider",
    };
  }

  const { width, height, depth } = input.dimensions_mm;
  const res = await fetchImpl("https://api.replicate.com/v1/predictions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
      Prefer: "wait=120",
    },
    body: JSON.stringify({
      version,
      input: {
        image: input.product_image_url,
        width_mm: width,
        height_mm: height,
        depth_mm: depth,
      },
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    return {
      mesh_url: null,
      status: "error",
      message: `Replicate ${res.status}: ${body.slice(0, 500)}`,
    };
  }

  const data = (await res.json()) as {
    id?: string;
    status?: string;
    output?: unknown;
    error?: string;
  };

  const meshUrl = pickGlbUrl(data.output);
  if (meshUrl) {
    return { mesh_url: meshUrl, status: "ready", job_id: data.id };
  }

  if (data.status === "processing" || data.status === "starting") {
    return {
      mesh_url: null,
      status: "pending",
      job_id: data.id,
      message: "Replicate prediction still running",
    };
  }

  return {
    mesh_url: null,
    status: "error",
    job_id: data.id,
    message: data.error ?? "Replicate returned no GLB URL",
  };
}

function pickGlbUrl(output: unknown): string | null {
  if (!output) return null;
  if (typeof output === "string" && /\.glb(\?|$)/i.test(output)) {
    return output;
  }
  if (Array.isArray(output)) {
    for (const item of output) {
      const found = pickGlbUrl(item);
      if (found) return found;
    }
    return null;
  }
  if (typeof output === "object" && output !== null) {
    const record = output as Record<string, unknown>;
    for (const key of ["mesh", "model", "glb", "model_file", "output"]) {
      const found = pickGlbUrl(record[key]);
      if (found) return found;
    }
  }
  return null;
}
