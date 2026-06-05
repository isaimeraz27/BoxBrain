import type { Component, Project } from "@boxbrain/core";
import type { ComponentPlacement3D } from "./types";

const MM_TO_SCENE = 0.001;
const GAP_MM = 8;

/**
 * Pack components inside enclosure (origin-centered) for Three.js preview.
 */
export function computeComponentPlacements(
  project: Project,
): ComponentPlacement3D[] {
  const { width_mm, height_mm, depth_mm } = project.enclosure;
  const placements: ComponentPlacement3D[] = [];

  let cursorX = -width_mm / 2 + GAP_MM;
  let cursorZ = -depth_mm / 2 + GAP_MM;
  let rowMaxDepth = 0;
  const shelfY = -height_mm / 2 + GAP_MM;

  for (const c of project.components) {
    const w = Math.max(c.dimensions_mm.width, 1);
    const h = Math.max(c.dimensions_mm.height, 1);
    const d = Math.max(c.dimensions_mm.depth, 1);

    if (cursorX + w > width_mm / 2 - GAP_MM) {
      cursorX = -width_mm / 2 + GAP_MM;
      cursorZ += rowMaxDepth + GAP_MM;
      rowMaxDepth = 0;
    }

    if (cursorZ + d > depth_mm / 2 - GAP_MM) {
      cursorX = -width_mm / 2 + GAP_MM;
      cursorZ = -depth_mm / 2 + GAP_MM;
      rowMaxDepth = 0;
    }

    const x = cursorX + w / 2;
    const y = shelfY + h / 2;
    const z = cursorZ + d / 2;

    placements.push({
      id: c.id,
      name: c.name,
      x: x * MM_TO_SCENE,
      y: y * MM_TO_SCENE,
      z: z * MM_TO_SCENE,
      width: w * MM_TO_SCENE,
      height: h * MM_TO_SCENE,
      depth: d * MM_TO_SCENE,
      product_image_url: c.product_image_url,
      mesh_url: c.mesh_url,
      category: c.category,
    });

    cursorX += w + GAP_MM;
    rowMaxDepth = Math.max(rowMaxDepth, d);
  }

  return placements;
}

export function enclosureSizeM(project: Project): [number, number, number] {
  const s = MM_TO_SCENE;
  return [
    project.enclosure.width_mm * s,
    project.enclosure.height_mm * s,
    project.enclosure.depth_mm * s,
  ];
}

export function categoryColor(category: Component["category"]): string {
  const map: Record<string, string> = {
    compute: "#3b82f6",
    camera: "#8b5cf6",
    router: "#06b6d4",
    switch: "#14b8a6",
    battery: "#f59e0b",
    power_supply: "#ef4444",
    fan: "#64748b",
    sensor: "#84cc16",
    relay: "#a855f7",
    enclosure: "#475569",
    other: "#94a3b8",
  };
  return map[category] ?? "#94a3b8";
}

export function proxyImageUrl(url: string): string {
  return `/api/proxy-image?url=${encodeURIComponent(url)}`;
}

/** Route external GLB through same-origin proxy for useGLTF. */
export function proxyMeshUrl(url: string): string {
  if (url.startsWith("/")) return url;
  return `/api/proxy-mesh?url=${encodeURIComponent(url)}`;
}
