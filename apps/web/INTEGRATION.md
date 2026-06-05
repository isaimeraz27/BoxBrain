# Wiring Person 1 UI to BoxBrain API

If your teammate uploaded a separate demo UI, it is **not on `main` in GitHub yet** (as of last check). Only `apps/web` exists locally with a temporary `DemoApp`.

## API routes (same origin when UI runs in this Next app)

| Route | Body | Response |
|-------|------|----------|
| `POST /api/extract` | `{ links: [{ url, quantity? }] }` | `{ components, extractions }` |
| `POST /api/analyze` | `{ project }` | `{ analysis, result }` |
| `POST /api/report` | `{ project, analysis }` | `{ report, markdown_export? }` |
| `GET /api/proxy-image?url=...` | — | image bytes (for 3D textures) |

## Client helper

```ts
// apps/web/lib/boxbrain-api.ts
export async function extractLinks(links: { url: string; quantity?: number }[]) {
  const res = await fetch("/api/extract", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ links }),
  });
  if (!res.ok) throw new Error((await res.json()).error);
  return res.json();
}
```

## Replace the temp UI

1. Drop Person 1 components into `apps/web/components/` (or their own folder).
2. Replace `app/page.tsx` to render their root component instead of `DemoApp`.
3. Call the routes above — do **not** duplicate analyze math in the browser.
4. For 3D: import `Scene3D` from `@/components/Scene3D` with `computeComponentPlacements(project)`.

## Env

Create **`/BoxBrain/.env`** at repo root (gitignored):

```
ANTHROPIC_API_KEY=your-key-here
```

Next.js loads this via `src/ai/config.ts` (searches repo root and `apps/web`).

## Dev server

```bash
npm run dev   # http://localhost:3001
```

## 3D meshes

Phase 1 splits **product images** (extract) from **GLB meshes** (image-to-3D).

### Data model

- `Component.product_image_url` — best photo from the catalog page (texture on box fallback).
- `Component.mesh_url` — optional GLB URL; when set, `Scene3D` uses `useGLTF` and scales to `dimensions_mm`.
- Extract batch responses include `image_candidates[]` per link (`{ url, score, source }`) from og/meta, JSON-LD, galleries, and `<img>` tags.

`mesh_url` lives on the core `Component` schema (not a sidecar map) so analyze/report and the assembly viewer share one shape.

### Extract image catalog

`@boxbrain/extract` ranks images via `extractImageCatalog()` + `extractJsonLdImages()`. Each successful extraction in `extractions[].result.image_candidates` lists ranked candidates for UI pickers or mesh input.

### Image-to-3D pipeline

`packages/extract/src/mesh-pipeline.ts` — `generateMeshFromImage({ product_image_url, dimensions_mm })`.

| Env | Purpose |
|-----|---------|
| `ENABLE_MESH_GENERATION` | `true` to call external APIs (default off) |
| `MESH_PROVIDER` | `meshy` (default when key starts with `msy_`) or `replicate` |
| `MESH_API_KEY` | Meshy `msy_…` or Replicate token |
| `MESH_REPLICATE_VERSION` | Replicate model version id when using Replicate |

Without these, the pipeline returns `{ mesh_url: null, status: "skipped" }` and the viewer keeps box + texture fallback.

After link extraction, the UI calls `POST /api/mesh/batch` with `{ components: Component[] }` (sequential Meshy jobs, up to 6 parts). Single-part: `POST /api/mesh` with `{ product_image_url, dimensions_mm, component_id? }`. GLB URLs are loaded via `/api/proxy-mesh?url=…` for CORS.

### Viewer

`computeComponentPlacements(project)` passes `mesh_url` into `Scene3D`. GLB hosts must allow CORS or be same-origin; use a CDN or proxy if loads fail.

### Testing locally

```bash
npm run build:core && npm run build:extract
# Extract a product link in the UI — check extractions[].result.image_candidates
curl -s -X POST http://localhost:3001/api/mesh \
  -H 'Content-Type: application/json' \
  -d '{"product_image_url":"https://example.com/product.jpg","dimensions_mm":{"width":100,"height":50,"depth":30}}'
```
