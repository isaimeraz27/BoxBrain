# BoxBrain API & integration contract

**Source of truth** for Person 1 (frontend), Person 2 (rules/core), and Person 3 (AI extraction + report). Update this file when endpoints or payloads change — `AI Hackathon Ideas.md` links here.

## Product pipeline

```text
POST /api/extract   →  Component[] from user links (AI)
POST /api/analyze   →  AnalysisResult from Project (deterministic)
POST /api/report    →  narrative + markdown (AI, grounded in result)
```

**Live demo:** kiosk (or user) product links → extract → analyze → report.  
**Not the live demo:** `GET /api/demo/backup` (hard-coded LPR fixture for tests/fallback).

## Deployment target

| Layer | Platform | Owner |
|-------|----------|--------|
| Web app + API routes | **Vercel** (Next.js App Router) | Person 1 |
| Deterministic analysis | **`@boxbrain/core`** | Person 2 |
| Link → spec extraction + report prose | OpenAI on Vercel | Person 3 |
| Project persistence | **Supabase** (Postgres JSONB) | Person 1 |

## Shared types

Import from `@boxbrain/core`:

| Symbol | Use |
|--------|-----|
| `Component`, `Project`, `AnalysisResult` | API bodies |
| `ComponentSchema`, `ProjectSchema` | Validate extract + analyze inputs |
| `analyze(project)` | Deterministic analysis |
| `getBackupDemoProject()` | Dev/fallback/CI only (LPR fixture) |

Optional on `Component` after extraction:

- `extraction_confidence`: `"high" \| "medium" \| "low"`
- `extraction_fields_missing`: `string[]`
- `source_url`: original link

---

## HTTP API (Person 1 implements in `apps/web`)

Base URL: same origin (`https://<vercel-app>/api/...`).

### `POST /api/extract` (Person 3) — **primary input path**

Turns product URLs into validated `Component` rows.

**Request**

```json
{
  "links": [
    { "url": "https://vendor.example/nuc-13", "quantity": 1 },
    { "url": "https://vendor.example/poe-switch", "quantity": 1 }
  ],
  "page_text_by_url": {
    "https://vendor.example/nuc-13": "optional: pre-fetched HTML or user-pasted specs"
  }
}
```

**Response `200`**

```json
{
  "components": [ { "...": "Component" } ],
  "extractions": [
    {
      "url": "https://vendor.example/nuc-13",
      "confidence": "medium",
      "fields_missing": ["operating_temp_c", "weight_kg"],
      "validation_errors": []
    }
  ]
}
```

**Response `207` or `200` with partial** (optional): some links failed; return `failed: [{ url, error }]`.

**Implementation notes (Person 3)**

1. Fetch page text server-side when possible (respect robots/timeouts).
2. Call OpenAI with structured output → `Component` shape.
3. Run `ComponentSchema.safeParse` per component; return validation errors to UI.
4. Never invent required numeric fields — omit and list in `fields_missing`.

**Person 1 UI:** show per-link status (extracting / ok / needs manual edit), editable spec table before Analyze.

---

### `POST /api/analyze` (Person 2 logic via core)

Deterministic only. No OpenAI.

**Request**

```json
{
  "project": {
    "id": "user-project-1",
    "name": "Indoor Edge AI Kiosk",
    "enclosure": { "...": "..." },
    "environment": { "...": "..." },
    "requirements": { "...": "..." },
    "components": [ { "...": "from /api/extract or manual edits" } ]
  }
}
```

**Response `200`**

```json
{
  "result": { "...": "AnalysisResult" }
}
```

**Response `400`**

```json
{
  "error": "validation_failed",
  "details": [ { "path": ["components", 0, "dimensions_mm"], "message": "..." } ]
}
```

```ts
import { analyze, ProjectSchema } from "@boxbrain/core";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = ProjectSchema.safeParse(body.project);
  if (!parsed.success) {
    return Response.json(
      { error: "validation_failed", details: parsed.error.issues },
      { status: 400 },
    );
  }
  return Response.json({ result: analyze(parsed.data) });
}
```

---

### `POST /api/report` (Person 3)

Narrative layer. **Must not recalculate** power/PoE/battery/score.

**Request**

```json
{
  "project": { "...": "Project" },
  "result": { "...": "AnalysisResult" }
}
```

**Response `200`**

```json
{
  "executive_summary": "string",
  "top_risks": ["string"],
  "compatibility_analysis": "string",
  "wiring_recommendations": ["string"],
  "layout_recommendations": ["string"],
  "missing_information": ["string"],
  "final_verdict": "string",
  "markdown_export": "string"
}
```

---

### `GET /api/demo/backup` (dev & emergency fallback only)

Returns LPR seed fixture — **not** the primary demo story.

**Response `200`**

```json
{
  "project": { "...": "Project" },
  "result": { "...": "AnalysisResult" },
  "meta": { "fixture": "backup-lpr-pedestal", "for": "ci_and_fallback_only" }
}
```

```ts
import { analyze, getBackupDemoProject } from "@boxbrain/core";

export async function GET() {
  const project = getBackupDemoProject();
  return Response.json({
    project,
    result: analyze(project),
    meta: { fixture: "backup-lpr-pedestal", for: "ci_and_fallback_only" },
  });
}
```

### `GET /api/health`

```json
{ "ok": true, "version": "0.1.0" }
```

---

## Supabase schema

```sql
create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  name text not null,
  payload jsonb not null, -- Project JSON (enclosure, env, requirements)
  component_links jsonb,  -- [{ url, quantity }] before extraction
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table analysis_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  result jsonb not null,
  created_at timestamptz default now()
);
```

**Frontend flow (production)**

1. User creates project constraints → save `projects.payload` + `component_links`.
2. User pastes links → `POST /api/extract` → merge into `payload.components` → save.
3. User edits specs in UI → save.
4. `POST /api/analyze` → show dashboard; optional snapshot row.
5. `POST /api/report` → export tab.

**Frontend flow (fallback)**

- `GET /api/demo/backup` only when demonstrating without network or extract is down.

---

## Frontend checklist

- [ ] Link input (multi-row URL + quantity)
- [ ] Call `/api/extract` per batch; show confidence + missing fields
- [ ] Editable spec table bound to `Component`
- [ ] `POST /api/analyze` on Analyze
- [ ] `POST /api/report` on Export
- [ ] `@boxbrain/core` types in forms — no duplicated formulas
- [ ] Do **not** ship hard-coded demo as the default landing experience

## Ownership

| Endpoint | Owner |
|----------|--------|
| `/api/extract` | Person 3 |
| `/api/analyze` | Person 2 (`@boxbrain/core`) |
| `/api/report` | Person 3 |
| `/api/demo/backup` | Person 1 (thin wrapper) |
| UI + Supabase | Person 1 |

## Changelog

| Date | Change |
|------|--------|
| 2026-06-04 | Initial contract |
| 2026-06-04 | Added `POST /api/extract`; primary demo = link pipeline; LPR → `/api/demo/backup` |
