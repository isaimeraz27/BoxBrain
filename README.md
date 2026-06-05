# BoxBrain

Pre-CAD hardware assembly design review: paste product links, extract specs, run deterministic checks, preview 3D layout.

## Quick start (demo app)

```bash
cp .env.example .env
# Add ANTHROPIC_API_KEY (required for link extraction + AI reports)

npm install
npm run build:core
npm run build:extract
npm run dev
```

Open [http://localhost:3001](http://localhost:3001), paste product URLs, click **Extract & Analyze**.

Requires `ANTHROPIC_API_KEY` in a **`.env` file at the repo root** (see `.env.example`). There is no committed key in the repo — only placeholders.

## What runs

| Step | Package / route |
|------|-----------------|
| Fetch page + images | `@boxbrain/extract` |
| AI → `Component` JSON | Claude via `POST /api/extract` |
| Power / PoE / fit / thermal | `@boxbrain/core` → `POST /api/analyze` |
| Design report | `POST /api/report` |
| 3D textured boxes | `apps/web` Three.js scene |

## Monorepo

- `packages/core` — rules engine
- `packages/extract` — URL fetch + spec extraction
- `apps/web` — Next.js demo UI
- `src/` — AI report generation (used by web API routes)

## Scripts

- `npm run dev` — Next.js on **port 3001** (change with `PORT=3002 npm run dev -w @boxbrain/web`)
- `npm test` — core rules tests
- `npm run demo:report` — CLI report on backup LPR fixture
