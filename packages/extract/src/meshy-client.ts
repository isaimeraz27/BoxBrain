const MESHY_BASE = "https://api.meshy.ai/openapi/v1";

export type MeshyTaskStatus =
  | "PENDING"
  | "IN_PROGRESS"
  | "SUCCEEDED"
  | "FAILED"
  | "CANCELED";

export type MeshyImageTo3dTask = {
  id: string;
  status: MeshyTaskStatus;
  progress?: number;
  model_urls?: { glb?: string };
  task_error?: { message?: string };
};

export async function meshyCreateImageTo3d(
  apiKey: string,
  input: { image_url: string },
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const res = await fetchImpl(`${MESHY_BASE}/image-to-3d`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      image_url: input.image_url,
      ai_model: "latest",
      should_texture: true,
      should_remesh: false,
      target_formats: ["glb"],
      image_enhancement: false,
      pose_mode: "",
    }),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Meshy create ${res.status}: ${body.slice(0, 400)}`);
  }

  const data = (await res.json()) as { result?: string };
  if (!data.result) {
    throw new Error("Meshy returned no task id");
  }
  return data.result;
}

export async function meshyGetImageTo3dTask(
  apiKey: string,
  taskId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<MeshyImageTo3dTask> {
  const res = await fetchImpl(`${MESHY_BASE}/image-to-3d/${taskId}`, {
    headers: { Authorization: `Bearer ${apiKey}` },
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Meshy get ${res.status}: ${body.slice(0, 400)}`);
  }

  return (await res.json()) as MeshyImageTo3dTask;
}

export async function meshyPollImageTo3d(
  apiKey: string,
  taskId: string,
  opts: {
    fetchImpl?: typeof fetch;
    pollIntervalMs?: number;
    maxWaitMs?: number;
  } = {},
): Promise<MeshyImageTo3dTask> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const pollIntervalMs = opts.pollIntervalMs ?? 3000;
  const maxWaitMs = opts.maxWaitMs ?? 360_000;
  const started = Date.now();

  while (Date.now() - started < maxWaitMs) {
    const task = await meshyGetImageTo3dTask(apiKey, taskId, fetchImpl);
    if (task.status === "SUCCEEDED") return task;
    if (task.status === "FAILED" || task.status === "CANCELED") {
      throw new Error(
        task.task_error?.message ?? `Meshy task ${task.status}`,
      );
    }
    await sleep(pollIntervalMs);
  }

  throw new Error("Meshy task timed out");
}

/** Fetch product image server-side and send as data URI (Meshy + bot-blocked URLs). */
export async function imageUrlToDataUri(
  imageUrl: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  const res = await fetchImpl(imageUrl, {
    headers: {
      "User-Agent": "Mozilla/5.0 (compatible; BoxBrain/1.0)",
      Accept: "image/*,*/*;q=0.8",
    },
    redirect: "follow",
  });

  if (!res.ok) {
    throw new Error(`Image fetch ${res.status} for Meshy input`);
  }

  const type = res.headers.get("content-type") ?? "image/jpeg";
  const mime =
    type.startsWith("image/") ? type.split(";")[0].trim() : "image/jpeg";
  const buffer = await res.arrayBuffer();
  const base64 = Buffer.from(buffer).toString("base64");
  return `data:${mime};base64,${base64}`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
