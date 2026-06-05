# Vercel deployment (fix 404 / auth wall)

BoxBrain is a **monorepo**. The Next.js app lives in `apps/web/`, not the repo root.

## Issue A — Preview URL shows login / “Authentication Required” (401)

URLs like:
```
https://box-brain-bapw6z8ow-isaimeraz27-5193s-projects.vercel.app/
```

This is **Vercel Deployment Protection** — the app may be deployed fine, but Vercel blocks public access.

### Fix

1. [vercel.com/dashboard](https://vercel.com/dashboard) → **box-brain** project  
2. **Settings** → **Deployment Protection**  
3. For a public hackathon demo, **disable** protection on **Preview** (and **Production** if enabled)  
   - Or set to allow **public** access without Vercel login  
4. Save → **Redeploy**

After this, preview URLs work without logging into Vercel.

---

## Issue B — `box-brain.vercel.app` shows NOT_FOUND (404)

This means the **production domain** is not linked to a successful deployment (or Root Directory is wrong).

### Fix 1 — Root Directory (required)

1. **Settings** → **General**  
2. **Root Directory** → **Edit** → set to:

   ```
   apps/web
   ```

3. Save

### Fix 2 — Promote latest deployment to Production

1. **Deployments** tab  
2. Open the latest **Ready** deployment (green)  
3. Click **⋯** → **Promote to Production** (if not already)  
4. Or **Redeploy** from `main` with **Production** checked

### Fix 3 — Confirm domain

1. **Settings** → **Domains**  
2. Confirm `box-brain.vercel.app` is listed and assigned to **Production**

---

## Build settings (auto from `apps/web/vercel.json`)

| Setting | Value |
|---------|--------|
| Framework | Next.js |
| Install | `cd ../.. && npm install && npm run build:core` |
| Build | `npm run build` |
| Output | (leave default — do not override) |

## Environment variables

Set in **Settings → Environment Variables** (Production + Preview + Development):

- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY` (your **sk** key)
- `ANTHROPIC_API_KEY`

## Verify after redeploy

Replace `YOUR-APP` with your Vercel URL:

```
https://YOUR-APP.vercel.app/api/health
```

Expected:

```json
{
  "ok": true,
  "integrations": { "anthropic": true, "supabase": true }
}
```

Then open:

```
https://YOUR-APP.vercel.app/
```

You should see the BoxBrain onboarding screen (not 404).

## Still 404?

1. Open latest **Deployment** → **Building** log — confirm build succeeded  
2. Confirm **Root Directory** is exactly `apps/web` (not `/apps/web`)  
3. **Framework Preset** = Next.js (not Other)  
4. Remove any custom **Output Directory** override in Vercel settings  
