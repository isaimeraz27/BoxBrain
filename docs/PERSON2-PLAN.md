# Person 2 — Rules Engine + Data Model Plan

## Goal

Deliver `@boxbrain/core`: validate AI-extracted specs, then run **deterministic** analysis `Project` → `AnalysisResult`. No URL scraping and no spec invention in this package.

## Product context

See **`AI Hackathon Ideas.md`** — live path is **links → AI extract → analyze → AI report**. Seeds here are **backup/CI only**.

## Package layout

```
packages/core/
  src/
    schemas/          # Zod + types (Component includes extraction metadata)
    warnings/         # Warning code constants
    rules/            # Deterministic checks
    seed/             # Backup LPR fixture + README
    analyze.ts
    index.ts
```

## Person 2 responsibilities (updated)

| In scope | Out of scope |
|----------|----------------|
| `ComponentSchema` / `ProjectSchema` validation | `POST /api/extract` (Person 3) |
| `analyze(project)` | Fetching product pages |
| Warning codes + scoring | OpenAI prompts |
| Flag `MISSING_*` when extracted fields are null | Hard-coded user-facing catalog |

After extraction, Person 1 sends a full `Project` to `POST /api/analyze`. Person 2 ensures invalid rows fail validation with clear Zod errors.

## Integration

See **[`docs/API-CONTRACT.md`](API-CONTRACT.md)**.

```ts
// Production
const { components } = await extractFromLinks(links); // Person 3
const project = { ...constraints, components };
const result = analyze(ProjectSchema.parse(project));

// Tests / fallback only
const result = analyze(getBackupDemoProject());
```

## Demo fixtures

| Fixture | Use |
|---------|-----|
| `getBackupDemoProject()` | LPR outdoor pedestal — tests, `/api/demo/backup` |
| Primary kiosk demo | Real URLs via `/api/extract` — no seed file required |

## Rules modules

Unchanged: physical-fit, power, poe, battery, environment, thermal, wiring, layout, buildability-score.

### `output_power_w`

PSU rated output vs downstream load — not `max_power_w` self-consumption.

### Scoring

Grouped penalties; backup LPR fixture targets `high_risk` band in tests.

## Tests

`analyze.demo.test.ts` uses `getDemoProject()` / backup fixture — validates rules, not the extract pipeline.

Person 3 should add extract integration tests in `apps/web` or a separate package.
