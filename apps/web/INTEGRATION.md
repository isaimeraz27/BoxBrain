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
