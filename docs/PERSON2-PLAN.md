# Person 2 — Rules Engine + Data Model Plan

## Goal

Deliver `@boxbrain/core`: deterministic analysis from `Project` → `AnalysisResult`, with no AI in the calculation path. Person 1 and Person 3 consume this via a single `analyze(project)` function.

## Package layout

```
packages/core/
  src/
    schemas/          # Zod + inferred TS types (spec from AI Hackathon Ideas.md)
    warnings/         # Warning code constants
    rules/            # One module per check domain
    seed/             # Demo LPR pedestal project + component library
    analyze.ts        # Orchestrator
    index.ts          # Public API
    analyze.demo.test.ts
```

## Phase 1 — Schemas (blocking)

| File | Contents |
|------|----------|
| `schemas/component.ts` | `ComponentSchema`, category enum, dimensions, power, PoE, battery, temp |
| `schemas/project.ts` | `ProjectSchema`, enclosure, environment, requirements |
| `schemas/analysis.ts` | `AnalysisResultSchema`, `WarningSchema`, `LayoutZoneSchema` |
| `schemas/index.ts` | Re-exports |

Types = `z.infer<typeof …>`.

## Phase 2 — Warning codes

Stable `code` strings for UI filtering and score penalties:

| Code | Domain | Typical severity |
|------|--------|------------------|
| `PHYSICAL_UTILIZATION_CAUTION` | fit | warning |
| `PHYSICAL_UTILIZATION_HIGH` | fit | critical |
| `PHYSICAL_UTILIZATION_NOT_RECOMMENDED` | fit | critical |
| `MISSING_POWER_SPEC` | power | warning |
| `POWER_SUPPLY_UNDERSIZED` | power | critical |
| `VOLTAGE_RAIL_MISMATCH` | power | critical |
| `MISSING_VOLTAGE_CONVERSION` | power | critical |
| `POE_BUDGET_EXCEEDED` | poe | critical |
| `POE_PORTS_EXCEEDED` | poe | critical |
| `POE_SPEC_UNKNOWN` | poe | info |
| `BATTERY_RUNTIME_BELOW_TARGET` | battery | warning |
| `BATTERY_TEMP_COLD` | battery | critical |
| `BATTERY_SPEC_UNKNOWN` | battery | warning |
| `ENV_COLD_RISK` | environment | warning/critical |
| `ENV_HEAT_RISK` | environment | warning/critical |
| `ENV_OUTDOOR_SUN` | environment | warning |
| `THERMAL_HIGH_SEALED` | thermal | critical |
| `THERMAL_MEDIUM` | thermal | warning |
| `MISSING_SPEC` | generic | warning |

## Phase 3 — Rule modules

Each exports a pure function returning partial result + `Warning[]`.

### `rules/physical-fit.ts`

- `enclosure_volume_mm3`, `component_volume_mm3`, `utilization_percent`
- Thresholds: &lt;35% ok, 35–55% caution, &gt;55% high, &gt;70% not recommended
- Disclaimer in message: volume ≠ physical fit

### `rules/power.ts`

- Sum `typical_power_w` / `max_power_w` × quantity
- Compare to `power_supply` `max_power_w` if present
- Voltage rail graph: match `input_voltage` to `output_voltage` from supplies/batteries; flag 12V battery vs 48V PoE switch

### `rules/poe.ts`

- `required_poe_w`, `available_poe_w`, port counts
- Warn IR/night draw note on cameras

### `rules/battery.ts`

- `runtime = capacity_wh / load * 0.85` (typical and max)
- Compare to `desired_backup_runtime_hours`
- Battery temp vs project ambient

### `rules/environment.ts`

- Per-component `operating_temp_c` vs project min/max
- Outdoor + direct sun bump severity

### `rules/thermal.ts`

- `heat_load_w = total_typical_w`
- Risk: &lt;25 low, 25–75 medium, &gt;75 high; sealed outdoor + &gt;50W caution

### `rules/wiring.ts`

- Category-based deterministic `recommendations[]` and `missing_items[]` (fuse, glands, surge, DIN rail, etc.)

### `rules/layout.ts`

- `LayoutZone[]`: bottom (battery/PSU), middle (compute/router), side (switch), top (cable entry)
- Simple x/y/w/h in enclosure coordinate space (mm or normalized 0–100)

### `rules/buildability-score.ts`

- Start 100, apply penalties from spec, clamp 0–100
- Map score → `summary.status` + `headline`

## Phase 4 — Orchestrator

`analyze(project: Project): AnalysisResult`

1. Run all rule modules
2. Merge `all_warnings`
3. Compute score + summary
4. Attach layout zones
5. Return fully populated `AnalysisResult` (summary headline can be template-based; Person 3 AI rewrites)

## Phase 5 — Seed data

- `seed/demo-project.ts` — exact JSON from hackathon doc
- `seed/components.ts` — reusable catalog entries
- `getDemoProject(): Project` helper

## Phase 6 — Tests

`analyze.demo.test.ts` asserts demo project produces expected warning codes:

- Battery runtime below 4h
- Battery cold at -10°C
- Thermal risk (sealed outdoor + sun)
- Voltage / 12V vs 48V architecture gap
- PoE likely OK (no `POE_BUDGET_EXCEEDED`)

## Integration contract (for Person 1 & 3)

See **[`docs/API-CONTRACT.md`](API-CONTRACT.md)** for HTTP routes, Supabase schema, and deployment.

```ts
import { analyze, getDemoProject, type AnalysisResult } from "@boxbrain/core";

const result = analyze(getDemoProject());
// POST /api/analyze { project } → { result }
// Person 3: POST /api/report { project, result }
```

### Component field: `output_power_w`

On `power_supply` components, `max_power_w` is usually **self-consumption**. Rated deliverable capacity uses **`output_power_w`** (demo PSU: 150 W). `POWER_SUPPLY_UNDERSIZED` compares downstream load to `output_power_w`, not `max_power_w`.

### Demo buildability score

Grouped penalties avoid double-counting (e.g. voltage + conversion = one −20). Demo targets **`high_risk`** (40–64), headline *“prototypeable with changes”*, not score 0.

## Agent split (this session)

| Agent | Owns |
|-------|------|
| A | `schemas/*`, `warnings/codes.ts`, `index.ts` stubs |
| B | `rules/*` (all check functions) |
| C | `seed/*`, `analyze.ts`, `buildability-score` integration, tests |

## Out of scope (Person 2)

- Next.js UI, API routes (Person 1 can add thin wrapper)
- OpenAI prompts / Markdown export (Person 3)
- Real scraping, CAD, CFD
