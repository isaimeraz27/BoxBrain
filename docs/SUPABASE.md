# Supabase setup

BoxBrain stores projects, analysis snapshots, and AI reports in Supabase Postgres.

## 1. Create a Supabase project

1. Go to [supabase.com/dashboard](https://supabase.com/dashboard)
2. **New project** → pick name + password + region
3. Wait for the database to finish provisioning

## 2. Run the migration

Open **SQL Editor** in Supabase and paste the contents of:

```
supabase/migrations/001_initial_schema.sql
```

Click **Run**. This creates:

| Table | Purpose |
|-------|---------|
| `projects` | Project constraints + full Project JSON + optional component links |
| `analysis_snapshots` | Cached `@boxbrain/core` analyze results |
| `ai_reports` | Claude/fallback reports + Markdown export |

## 3. Add credentials to `.env`

From **Project Settings → API** (or **API Keys** tab):

```bash
SUPABASE_URL=https://xxxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=sk_...   # secret key (sk) — server only, never in frontend
```

New Supabase projects show **pk** (publishable) and **sk** (secret) instead of anon/service_role.
Use **sk** for BoxBrain. **pk** is for the browser later (Person 1's frontend).

Copy from `.env.example` and fill in values.

## 4. Test the connection

```bash
npm run test:db
```

Runs: connect → save demo project → analyze → snapshot → AI report → persist.

## Usage in code

```typescript
import {
  createProject,
  runAndPersistProjectWorkflow,
  getLatestAnalysisSnapshot,
  getLatestAIReport,
} from "./db/index.js";
```

Person 1 can call these from Next.js API routes on Vercel using the **service role key** (server-side only).

## Security notes

- Never put `SUPABASE_SERVICE_ROLE_KEY` in client-side code or GitHub
- Use Row Level Security policies (included in migration) when adding Supabase Auth
- For hackathon demo, server routes use service role; add user auth later
