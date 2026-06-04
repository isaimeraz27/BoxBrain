# BoxBrain API Contract

Preliminary hardware assembly design-review API. All endpoints use **POST** and **JSON** bodies.

**Disclaimer:** Responses provide preliminary design-review guidance only—not certified engineering approval.

---

## Endpoints

| Method | Path | Handler | Description |
|--------|------|---------|-------------|
| POST | `/api/analyze` | `routeAnalyze` | Rules engine → `AnalysisResult` |
| POST | `/api/report` | `routeReport` | Claude Opus report → `AIReport` (fallback templates if no API key) |
| POST | `/api/analyze-and-report` | `routeAnalyzeAndReport` | Analyze then report in one call |

Types live in `src/api/types.ts`. Route wiring in `src/api/routes.ts`.

---

## POST /api/analyze

### Request

Accepts either `{ "project": Project }` or a bare `Project` object.

```json
{
  "project": {
    "id": "demo-lpr-pedestal",
    "name": "Outdoor LPR Pedestal",
    "enclosure": {
      "width_mm": 400,
      "height_mm": 600,
      "depth_mm": 250,
      "material": "powder-coated steel",
      "sealed": true,
      "has_fan": false,
      "has_vents": false
    },
    "environment": {
      "location_type": "outdoor",
      "min_temp_c": -10,
      "max_temp_c": 45,
      "sun_exposure": "direct",
      "humidity": "high"
    },
    "requirements": {
      "desired_backup_runtime_hours": 4,
      "service_clearance_mm": 50,
      "preferred_mounting": ["DIN rail", "panel"]
    },
    "components": [
      {
        "id": "jetson",
        "name": "NVIDIA Jetson Edge AI Computer",
        "category": "compute",
        "quantity": 1,
        "dimensions_mm": { "width": 100, "height": 70, "depth": 50 },
        "input_voltage": { "min_v": 9, "max_v": 20, "nominal_v": 12, "type": "DC" },
        "typical_power_w": 25,
        "max_power_w": 60,
        "operating_temp_c": { "min": -25, "max": 80 },
        "mounting": "panel"
      },
      {
        "id": "lpr-camera",
        "name": "PoE LPR Camera",
        "category": "camera",
        "quantity": 2,
        "dimensions_mm": { "width": 95, "height": 95, "depth": 230 },
        "input_voltage": { "min_v": 44, "max_v": 57, "nominal_v": 48, "type": "PoE" },
        "typical_power_w": 12,
        "max_power_w": 25,
        "poe_required": true,
        "poe_class": "802.3at",
        "poe_power_w": 25,
        "operating_temp_c": { "min": -30, "max": 60 },
        "mounting": "wall"
      },
      {
        "id": "router",
        "name": "Industrial LTE Router",
        "category": "router",
        "quantity": 1,
        "dimensions_mm": { "width": 115, "height": 95, "depth": 35 },
        "input_voltage": { "min_v": 9, "max_v": 36, "nominal_v": 12, "type": "DC" },
        "typical_power_w": 8,
        "max_power_w": 15,
        "operating_temp_c": { "min": -20, "max": 65 },
        "mounting": "DIN rail"
      },
      {
        "id": "poe-switch",
        "name": "4-Port Industrial PoE Switch",
        "category": "switch",
        "quantity": 1,
        "dimensions_mm": { "width": 145, "height": 120, "depth": 45 },
        "input_voltage": { "min_v": 48, "max_v": 56, "nominal_v": 54, "type": "DC" },
        "typical_power_w": 10,
        "max_power_w": 15,
        "poe_budget_w": 60,
        "port_count": 4,
        "operating_temp_c": { "min": -40, "max": 75 },
        "mounting": "DIN rail"
      },
      {
        "id": "battery",
        "name": "12V Backup Battery",
        "category": "battery",
        "quantity": 1,
        "dimensions_mm": { "width": 180, "height": 165, "depth": 75 },
        "output_voltage": { "nominal_v": 12, "type": "DC" },
        "battery_capacity_wh": 120,
        "operating_temp_c": { "min": 0, "max": 45 },
        "mounting": "panel"
      },
      {
        "id": "power-supply",
        "name": "48V DIN Rail Power Supply",
        "category": "power_supply",
        "quantity": 1,
        "dimensions_mm": { "width": 125, "height": 125, "depth": 65 },
        "input_voltage": { "min_v": 100, "max_v": 240, "nominal_v": 120, "type": "AC" },
        "output_voltage": { "nominal_v": 48, "type": "DC" },
        "typical_power_w": 5,
        "max_power_w": 10,
        "operating_temp_c": { "min": -25, "max": 70 },
        "mounting": "DIN rail"
      }
    ]
  }
}
```

### Response `200`

```json
{
  "analysis": {
    "buildability_score": 54,
    "summary": {
      "status": "high_risk",
      "headline": "Prototypeable with changes: battery runtime, cold-weather battery rating, thermal design, and 12 V→48 V power architecture need attention."
    },
    "power": {
      "total_typical_w": 72,
      "total_max_w": 150,
      "warnings": []
    },
    "poe": {
      "required_poe_w": 50,
      "available_poe_w": 60,
      "port_count_required": 2,
      "port_count_available": 4,
      "warnings": []
    },
    "battery": {
      "capacity_wh": 120,
      "estimated_runtime_hours_typical": 1.42,
      "estimated_runtime_hours_max": 0.68,
      "desired_runtime_hours": 4,
      "warnings": []
    },
    "physical_fit": {
      "enclosure_volume_cm3": 60000,
      "component_volume_cm3": 31200,
      "utilization_percent": 52,
      "warnings": []
    },
    "environment": {
      "min_component_temp_c": -40,
      "max_component_temp_c": 80,
      "project_min_temp_c": -10,
      "project_max_temp_c": 45,
      "warnings": []
    },
    "thermal": {
      "estimated_heat_load_w": 72,
      "risk": "high",
      "warnings": []
    },
    "wiring": {
      "recommendations": ["Place battery and 48 V power supply in the bottom zone..."],
      "missing_items": ["DC-DC boost or UPS path from 12 V battery to 48 V PoE rail", "..."]
    },
    "layout": { "zones": [] },
    "all_warnings": [
      {
        "code": "BATTERY_RUNTIME_BELOW_DESIRED",
        "severity": "critical",
        "title": "Battery runtime below desired backup",
        "message": "Estimated ~1.4 h at typical load...",
        "affected_components": ["battery"]
      },
      {
        "code": "BATTERY_COLD_TEMP_MISMATCH",
        "severity": "critical",
        "title": "Battery not rated for minimum ambient",
        "message": "Backup battery minimum operating temperature is 0°C...",
        "affected_components": ["battery"]
      },
      {
        "code": "THERMAL_HIGH_RISK_SEALED_OUTDOOR",
        "severity": "critical",
        "title": "Thermal risk in sealed outdoor enclosure",
        "message": "Sealed enclosure with no fan/vents..."
      },
      {
        "code": "VOLTAGE_RAIL_MISMATCH",
        "severity": "critical",
        "title": "12 V battery vs 48 V PoE switch input",
        "message": "PoE switch expects ~48–56 V DC...",
        "affected_components": ["battery", "poe-switch"]
      },
      {
        "code": "POE_BUDGET_TIGHT",
        "severity": "warning",
        "title": "PoE budget close at maximum camera draw",
        "message": "Two cameras at 25 W max (50 W) on a 60 W PoE budget..."
      },
      {
        "code": "POWER_ARCHITECTURE_INCOMPLETE",
        "severity": "warning",
        "title": "Power architecture needs clarification",
        "message": "Document AC input → 48 V rail → 12 V loads..."
      },
      {
        "code": "OUTDOOR_SURGE_PROTECTION_NEEDED",
        "severity": "warning",
        "title": "Outdoor surge protection and grounding",
        "message": "Add surge protection on outdoor Ethernet/camera runs..."
      }
    ]
  }
}
```

> Stub handler returns the full warning objects in `all_warnings` and section-scoped arrays; the abbreviated JSON above omits duplicate nested warnings for readability.

### Errors `400`

```json
{ "error": "Missing project payload" }
```

---

## POST /api/report

### Request

```json
{
  "project": { "id": "demo-lpr-pedestal", "name": "Outdoor LPR Pedestal", "...": "..." },
  "analysis": { "buildability_score": 54, "all_warnings": [], "...": "..." }
}
```

Use the full `analysis` object from `/api/analyze`.

### Response `200`

```json
{
  "report": {
    "executive_summary": "Deterministic checks found significant compatibility risks...",
    "verdict": {
      "status": "high_risk",
      "headline": "Prototypeable with changes: battery runtime, cold-weather battery rating...",
      "confidence": "medium"
    },
    "top_risks": [
      {
        "rank": 1,
        "title": "Battery runtime below desired backup",
        "explanation": "Battery backup at typical load is estimated at 1.42 h...",
        "warning_codes": ["BATTERY_RUNTIME_BELOW_DESIRED"],
        "affected_components": ["battery"]
      }
    ],
    "sections": {
      "compatibility": { "title": "Compatibility & physical fit", "summary": "...", "key_findings": [] },
      "power": { "title": "Power budget", "summary": "...", "key_findings": [], "calculated_facts": ["Typical load: 72 W"] },
      "poe": { "title": "PoE budget", "summary": "...", "key_findings": [] },
      "battery": { "title": "Battery & runtime", "summary": "...", "key_findings": [] },
      "thermal": { "title": "Thermal", "summary": "...", "key_findings": [] },
      "environment": { "title": "Environment & temperature", "summary": "...", "key_findings": [] }
    },
    "wiring_recommendations": ["Place battery and 48 V power supply in the bottom zone..."],
    "layout_recommendations": ["Bottom — power (0, 0.7, 1×0.3): battery, power-supply."],
    "missing_information": ["DC-DC boost or UPS path from 12 V battery to 48 V PoE rail"],
    "assumptions": ["Battery runtime uses ~85% round-trip efficiency (rules engine default)."],
    "open_questions": ["What DC-DC boost or UPS path connects the 12 V battery to the 48 V PoE switch input?"],
    "disclaimer": "Preliminary verdict: High risk but may be prototypeable with changes..."
  }
}
```

> Uses **Claude Opus** (`claude-opus-4-8` by default) with structured JSON output when `ANTHROPIC_API_KEY` is set. Without a key, returns a template-based report from `generateFallbackReport()` using the same `AIReport` shape.

---

## POST /api/analyze-and-report

### Request

Same as `/api/analyze` (`{ project }` or bare `Project`).

### Response `200`

```json
{
  "analysis": { "buildability_score": 54, "...": "..." },
  "report": { "executive_summary": "...", "verdict": { "status": "high_risk", "headline": "...", "confidence": "medium" } }
}
```

---

## Warning codes

| Code | Severity | Demo meaning |
|------|----------|----------------|
| `BATTERY_RUNTIME_BELOW_DESIRED` | critical | 120 Wh battery cannot sustain 4 h at ~72 W typical |
| `BATTERY_COLD_TEMP_MISMATCH` | critical | Battery min 0°C vs project -10°C |
| `THERMAL_HIGH_RISK_SEALED_OUTDOOR` | critical | Sealed box, no vents/fan, direct sun |
| `VOLTAGE_RAIL_MISMATCH` | critical | 12 V backup vs 48 V PoE switch input |
| `POE_BUDGET_TIGHT` | warning | 50 W cameras on 60 W budget |
| `POWER_ARCHITECTURE_INCOMPLETE` | warning | AC/48 V/12 V rails and failover undocumented |
| `OUTDOOR_SURGE_PROTECTION_NEEDED` | warning | Outdoor camera/network protection |

Canonical constants: `WARNING_CODES` in `src/warnings/codes.ts` (re-exported from `src/types` and `src/api/analyze-handler`).

---

## Example curl commands

Save demo project to a file (or inline). Replace `localhost:3000` with your dev server.

```bash
# Analyze only
curl -s -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d @docs/fixtures/demo-lpr-project.json | jq '.analysis.buildability_score, .analysis.all_warnings[].code'

# Report (pipe analyze output)
curl -s -X POST http://localhost:3000/api/analyze \
  -H "Content-Type: application/json" \
  -d @docs/fixtures/demo-lpr-project.json > /tmp/analyze.json

curl -s -X POST http://localhost:3000/api/report \
  -H "Content-Type: application/json" \
  -d "$(jq -c '{ project: .project, analysis: .analysis }' /tmp/analyze.json)" | jq '.report.verdict.status'

# Analyze + report in one step
curl -s -X POST http://localhost:3000/api/analyze-and-report \
  -H "Content-Type: application/json" \
  -d @docs/fixtures/demo-lpr-project.json | jq '{ score: .analysis.buildability_score, verdict: .report.verdict.status }'
```

Until Next.js route files exist, import handlers directly in tests:

```ts
import { handleAnalyze } from "@/api/analyze-handler";
import { handleReport } from "@/api/report-handler";
```

---

## Anthropic (Claude Opus) setup

AI reports use the [Anthropic SDK](https://platform.claude.com/docs/en/api/client-sdks) with **structured outputs** (`messages.parse` + `zodOutputFormat`).

### Environment variables

Copy `.env.example` to `.env`:

```bash
ANTHROPIC_API_KEY=sk-ant-api03-...
ANTHROPIC_MODEL=claude-opus-4-8   # optional; default is Opus 4.8
ANTHROPIC_MAX_TOKENS=4096       # optional
```

If `ANTHROPIC_API_KEY` is unset, `/api/report` automatically falls back to deterministic template reports.

### Local demo (no Next.js required)

```bash
npm run demo:report
```

Implementation: `src/ai/anthropic-report.ts` → `callAnthropicForReport()` → wired in `src/api/report-handler.ts`.

---

## Next.js wiring (for Person 1)

Create three route files that delegate to `src/api/routes.ts`:

- `app/api/analyze/route.ts` → `export const POST = routeAnalyze` (or wrap `routeAnalyze`)
- `app/api/report/route.ts` → `routeReport`
- `app/api/analyze-and-report/route.ts` → `routeAnalyzeAndReport`
