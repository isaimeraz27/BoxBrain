# Vercel deployment (fix 404)

BoxBrain is a **monorepo**. The Next.js app lives in `apps/web/`, not the repo root.

## Required Vercel setting (most common 404 cause)

1. [vercel.com/dashboard](https://vercel.com/dashboard) → your **BoxBrain** project  
2. **Settings** → **General**  
3. **Root Directory** → click **Edit** → enter:

   ```
   apps/web
   ```

4. Save, then **Deployments** → **Redeploy** (use **Clear cache** if offered)

If Root Directory is blank or `.`, Vercel deploys the repo root (no Next.js app) → **404**.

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
