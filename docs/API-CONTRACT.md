# BoxBrain API & integration contract

**Source of truth** for Person 1 (frontend), Person 2 (rules/core), and Person 3 (AI/report). Update this file when endpoints or payloads change — the hackathon spec in `AI Hackathon Ideas.md` links here.

## Deployment target

| Layer | Platform | Owner |
|-------|----------|--------|
| Web app + API routes | **Vercel** (Next.js App Router) | Person 1 |
| Deterministic analysis | **`@boxbrain/core`** npm workspace package | Person 2 |
| AI narrative + export | Vercel serverless + OpenAI | Person 3 |
| Optional persistence | **Supabase** (Postgres) | Person 1 (schema), all (consumers) |

Person 2 does **not** need Supabase for rules to work. The frontend can call analyze in-process on Vercel or via API. Supabase stores projects for save/load demo.

## Shared types

Import from `@boxbrain/core` (monorepo path `packages/core`):

- `Project` — request body for analyze
- `AnalysisResult` — response from deterministic analyze
- `analyze(project)` — pure function, no network
- `getDemoProject()` — hackathon demo seed

Zod schemas: `ProjectSchema`, `AnalysisResultSchema` for validation at API boundaries.

## HTTP API (Person 1 implements in `apps/web`)

Base URL: same origin in production (`https://<vercel-app>/api/...`).

### `POST /api/analyze`

Runs **only** deterministic rules. No OpenAI.

**Request**

```json
{
  "project": { "...": "Project object" }
}
```

**Response `200`**

```json
{
  "result": { "...": "AnalysisResult object" }
}
```

**Response `400`**

```json
{
  "error": "validation_failed",
  "details": [ { "path": ["enclosure", "width_mm"], "message": "..." } ]
}
```

**Implementation sketch (Person 1)**

```ts
import { analyze, ProjectSchema } from "@boxbrain/core";

export async function POST(req: Request) {
  const body = await req.json();
  const parsed = ProjectSchema.safeParse(body.project);
  if (!parsed.success) {
    return Response.json({ error: "validation_failed", details: parsed.error.issues }, { status: 400 });
  }
  return Response.json({ result: analyze(parsed.data) });
}
```

### `GET /api/demo`

Returns the seeded LPR pedestal project + analysis (no DB).

**Response `200`**

```json
{
  "project": { "...": "Project" },
  "result": { "...": "AnalysisResult" }
}
```

**Implementation**

```ts
import { analyze, getDemoProject } from "@boxbrain/core";

export async function GET() {
  const project = getDemoProject();
  return Response.json({ project, result: analyze(project) });
}
```

### `POST /api/report` (Person 3)

AI layer on top of deterministic output. **Must not recalculate** power/PoE/battery/score.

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

Person 3 prompt: pass `project` + `result` JSON; instruct model not to invent specs or override numbers.

### `GET /api/health`

```json
{ "ok": true, "version": "0.1.0" }
```

## Supabase schema (optional hackathon)

Person 1 creates tables; Person 2/3 read/write via API only.

```sql
-- projects: one row per user project
create table projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  name text not null,
  payload jsonb not null, -- Project JSON
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- analysis_snapshots: cache last analyze result
create table analysis_snapshots (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references projects(id) on delete cascade,
  result jsonb not null, -- AnalysisResult JSON
  created_at timestamptz default now()
);
```

Frontend flow:

1. Load demo → `GET /api/demo` (no Supabase).
2. User edits → `POST /api/analyze` on each Analyze click (or debounced).
3. Save project → upsert `projects.payload`.
4. Generate report → `POST /api/report` with latest `project` + `result`.

Row Level Security: enable when auth exists; hackathon can use service role server-side only.

## Frontend integration checklist

- [ ] Add `@boxbrain/core` as workspace dependency in `apps/web/package.json`
- [ ] Implement routes above (copy from this doc)
- [ ] TypeScript: import types from `@boxbrain/core` for form state
- [ ] UI binds to `result.buildability_score`, `result.summary.status`, `result.all_warnings`, `result.layout.zones`
- [ ] Status badge map: `good` | `caution` | `high_risk` | `not_recommended`
- [ ] Do not duplicate formulas in the frontend — always use API or `analyze()` import

## Person 2 responsibilities

- Keep `packages/core` stable: breaking changes require updating this doc + notifying team
- Export `output_power_w` on `Component` for PSU sizing (not `max_power_w` self-draw)
- Publish warning codes via `WARNING_CODES` / `WarningCodes`

## Person 3 responsibilities

- Consume `POST /api/analyze` output or call `analyze()` in the report route
- Never invent dimensions, temps, or scores
- Markdown export uses deterministic `result` + AI prose

## Monorepo layout (recommended)

```
BoxBrain/
  apps/web/          # Next.js → Vercel
  packages/core/     # @boxbrain/core
  docs/
    API-CONTRACT.md  # this file
  AI Hackathon Ideas.md
```

Root `package.json` workspaces: `["apps/*", "packages/*"]`.

## Changelog

| Date | Change |
|------|--------|
| 2026-06-04 | Initial contract; `output_power_w`; demo score targets `high_risk` band |
