# BoxBrain — Product Context

## One-liner

**BoxBrain turns hardware product links and enclosure constraints into a buildability report, compatibility check, wiring guidance, and concept layout before you waste time in CAD.**

## How the product actually works (read this first)

BoxBrain is **not** a hard-coded demo catalog. The real product path is:

```text
User pastes product URLs (+ quantities)
        ↓
AI extracts structured Component specs from each link (dimensions, power, PoE, temps, etc.)
        ↓
Zod validation + confidence / missing-field flags
        ↓
Deterministic rules engine (@boxbrain/core) — math only, no hallucination
        ↓
AI writes the design-review narrative + export packet from facts + analysis JSON
```

| Stage | Technology | Owner |
|-------|------------|--------|
| Spec extraction from links | OpenAI + structured JSON (+ optional page fetch) | Person 3 |
| Validation & compatibility math | `@boxbrain/core` | Person 2 |
| UI, persistence, API routes | Next.js on Vercel + Supabase | Person 1 |

**Hard-coded seed projects** (in `packages/core/src/seed/`) exist only for **automated tests and offline dev** — not for the live demo judges see.

The live demo “aha”:

> “I pasted links to real parts I want to buy, BoxBrain extracted the specs, ran the checks, and caught problems before I opened CAD.”

## Product thesis

Hardware teams, integrators, and technical founders often assemble products from off-the-shelf components: cameras, routers, PoE switches, Jetsons, batteries, modems, relays, sensors, power supplies, enclosures, fans, and mounting hardware.

Before opening CAD or ordering parts, they need to know:

- Do the components physically fit?
- Are the voltages compatible?
- Is the total power draw acceptable?
- Does the PoE switch have enough budget?
- How long will the battery last?
- Will the system overheat?
- Are the components rated for the operating environment?
- What wiring, fusing, mounting, airflow, and service-clearance considerations are missing?

Existing engineering tools are powerful but too heavy for quick first-pass feasibility. BoxBrain is a **pre-CAD hardware assembly design-review copilot**.

---

## System architecture

```mermaid
flowchart LR
  A[User: project + enclosure + links] --> B[POST /api/extract]
  B --> C[AI: Component JSON per URL]
  C --> D[ComponentSchema.validate]
  D --> E[POST /api/analyze]
  E --> F[@boxbrain/core rules]
  F --> G[AnalysisResult]
  G --> H[POST /api/report]
  H --> I[AI: narrative + markdown export]
  G --> J[Dashboard UI]
  C --> J
```

**Trust model:** AI may *propose* specs from datasheets and marketing pages; the rules engine only *calculates* from structured fields. Anything not extracted is `null`/missing and surfaces as warnings — never silently guessed in math.

---

## What BoxBrain is

BoxBrain is a system that takes:

1. Product links or pasted specs
2. Enclosure dimensions
3. Operating environment constraints
4. Power/runtime requirements
5. Optional mounting/layout preferences

And returns:

1. Extracted component spec table
2. Physical fit analysis
3. Power budget analysis
4. PoE budget analysis
5. Battery runtime estimate
6. Thermal/environment risk analysis
7. Wiring recommendations
8. Layout recommendation
9. Risk list
10. Final buildability verdict

---

## What BoxBrain is not

For the hackathon, BoxBrain is **not**:

- A real CAD replacement
- A certified electrical engineering tool
- A thermal simulation engine
- A photorealistic rendering engine
- A universal web scraper
- A compliance/certification tool
- A source of final safety approval

The product should clearly state:

> BoxBrain provides preliminary design-review guidance only. Final designs should be reviewed by a qualified engineer or installer before production or deployment.

---

## Target users

Initial target users:

- Security system integrators
- LPR / access-control installers
- Industrial IoT builders
- Edge AI hardware teams
- Robotics prototyping teams
- Networking / telecom field installers
- Smart infrastructure and kiosk builders

**Primary demo use case** (what we show live):

> **Indoor Edge AI retail kiosk** — mini PC / NUC, touch display, receipt printer, PoE camera, PoE switch, UPS, and a compact wall-mount enclosure. User pastes **real product links** for each part.

**Backup demo** (if link extraction fails in the room): pre-built fixture only — see [Backup demo: Outdoor LPR pedestal](#backup-demo-outdoor-lpr-pedestal-dev--fallback-only).

Broader category long term:

> Off-the-shelf hardware assembly feasibility and design review.

---

## Core user flow

### Step 1 — Create project

User enters:

- Project name
- Enclosure dimensions
- Indoor/outdoor
- Minimum ambient temperature
- Maximum ambient temperature
- Desired battery backup runtime
- Notes about mounting, airflow, or field service needs

Example (primary demo):

```text
Project: Indoor Edge AI Kiosk
Enclosure: 500mm H x 400mm W x 200mm D (wall-mount box)
Environment: Indoor retail
Ambient range: 10°C to 35°C
Desired backup runtime: 30 minutes (UPS ride-through)
Notes: Customer-facing kiosk — needs display, printer, one PoE camera, wired LAN.
```

### Step 2 — Add components (product links)

**Primary input:** one or more **product page URLs** per line, with optional quantity.

```text
https://vendor.example/mini-pc-12th-gen          x1
https://vendor.example/elo-15-touch-open-frame   x1
https://vendor.example/star-tsp143iii-printer    x1
https://vendor.example/axis-poe-dome-camera        x1
https://vendor.example/netgear-gs108pp-poe         x1
https://vendor.example/apc-ups-425va             x1
```

**`POST /api/extract`** (Person 3) returns a `Component[]` per link:

- Parsed from page text the model can see (fetch HTML/PDF snippet or user-pasted spec block as fallback)
- Validated with `ComponentSchema`
- Per-link `confidence`, `fields_missing`, `source_url` preserved

**Secondary inputs** (when a link is thin):

- User pastes a spec table or datasheet excerpt for that row
- User manually edits extracted fields in the UI before Analyze

**Not the primary demo path:** picking from a hard-coded component library. Seeds in the repo are for **tests and fallback only**.

### Step 3 — Analyze (deterministic)

Rules engine runs on the **extracted** `Project.components` — same checks regardless of whether specs came from AI or manual edit.

The AI narrative layer must **not** invent calculations. `@boxbrain/core` calculates:

- Total power draw
- PoE load
- Battery runtime
- Component volume
- Estimated internal heat load
- Temperature compatibility
- Voltage mismatches
- Missing power conversion
- Clearance warnings

### Step 4 — Display result

The UI should show:

- Buildability score
- Green/yellow/red warnings
- Extracted specs table
- Power budget
- PoE budget
- Battery runtime
- Thermal risk
- Wiring recommendations
- Simple layout diagram
- Final recommendation

### Step 5 — Export packet

Optional if time allows.

Export a Markdown/PDF-style design review packet with:

- Project summary
- Component list
- Risks
- Recommendations
- Wiring notes
- Layout image
- Open questions

---

## MVP scope (working product)

The MVP must be demoable with **real links**, not a canned parts list.

### Must-have

- Project input form (enclosure, environment, requirements)
- **Multi-link input UI** — paste URLs, show extraction progress per link
- **`POST /api/extract`** — AI → structured `Component[]` + confidence / missing fields
- User can **review and edit** extracted specs before analyze
- **`POST /api/analyze`** — deterministic power, PoE, battery/UPS, fit, thermal, environment
- Buildability score + warning cards with stable `code`s
- AI design-review summary grounded in `AnalysisResult` (no math hallucination)
- Basic layout visualization (SVG / boxes)
- Supabase save/load of `Project` (links + extracted components)

### Nice-to-have

- Fetch product page server-side before extraction (better than URL-only)
- Export Markdown design packet
- Drag-and-drop layout editor
- “Ask BoxBrain” follow-up chat
- Pre-filled example links for kiosk demo (still runs through extract pipeline)

### Dev / fallback only (not the live story)

- `GET /api/demo/backup` — returns LPR fixture from `@boxbrain/core` seed for CI and emergency demo
- Unit tests use seed fixtures; judges should see link → extract → analyze

### Do not build

- Real CAD
- Real thermal CFD
- Real universal scraping
- Real STEP/STL export
- Real compliance/certification
- Real payment/user auth
- Complex multi-project database

---

## Team integration (read this)

Parallel work only stays aligned if everyone uses the same **API contract** and **shared package**:

| Artifact | Purpose |
|----------|---------|
| [`docs/API-CONTRACT.md`](docs/API-CONTRACT.md) | **Source of truth** for `/api/extract`, `/api/analyze`, `/api/report`, Supabase, ownership |
| `packages/core` (`@boxbrain/core`) | Person 2: Zod types, `analyze(project)`, seed fixtures for tests, warning codes |
| `docs/PERSON2-PLAN.md` | Person 2 implementation notes |

**Person 1** implements Next.js routes on Vercel per `API-CONTRACT.md` — link input UI, results dashboard, Supabase — no formula duplication.

**Person 2** owns schemas + rules; validates AI output with `ComponentSchema`; never scrapes URLs in core.

**Person 3** owns **`POST /api/extract`** and **`POST /api/report`**; extraction prompts must cite uncertainty; report must not override deterministic numbers.

Deployment: **Vercel** (app + API routes) + optional **Supabase** (project JSON persistence). Deterministic analysis runs on the server via `@boxbrain/core` (no separate rules microservice for hackathon).

---

## Suggested tech stack

Use whatever the team is fastest with. Recommended:

- **Frontend:** Next.js + React + Tailwind
- **Backend:** Next.js API routes or simple Express API
- **Schema validation:** Zod
- **AI model:** OpenAI API with structured JSON output
- **Visualization:** SVG, HTML/CSS grid, React Flow, or Three.js only if already familiar
- **Storage:** In-memory JSON or local file for hackathon
- **Export:** Markdown string, downloadable `.md`, or simple print view

Avoid anything that slows the team down.

---

## Team split for 3 people

### Person 1 — Frontend + demo flow

Owns:

- Main project page
- Component input UI
- Results dashboard
- Warning cards
- Buildability score
- Layout visualization
- Demo polish

Deliverables:

- User pastes **product links**, sees extracted spec table, can edit fields
- User clicks “Analyze” → dashboard with score, warnings, layout
- Optional: load backup fixture via dev route only

### Person 2 — Rules engine + data model

Owns:

- Component / Project / AnalysisResult schemas (Zod)
- Validation of AI-extracted components (reject or flag bad rows)
- Power budget calculation
- PoE budget calculation
- Battery runtime calculation
- Fit/volume calculation
- Temperature compatibility checks
- Risk scoring

Deliverables:

- Deterministic JSON result object
- No AI hallucination in calculations
- Clear warning codes and severity levels
- Reusable analysis function

### Person 3 — AI extraction + report generation

Owns:

- **Spec extraction** from product URLs (`POST /api/extract`)
- Structured JSON matching `Component` schema per link
- Confidence + `fields_missing` when datasheets are incomplete
- Report generation (`POST /api/report`) from `{ project, result }`
- Executive summary, wiring/layout narrative, Markdown export

Deliverables:

- Pasting 4–6 kiosk demo links yields a usable `Component[]` (with honest gaps)
- Extraction does not fabricate certainties — unknown stays unknown
- Report explains deterministic results; never overrides watts, runtime, or score

---

## Core data model

### Component

```ts
type Component = {
  id: string;
  name: string;
  category:
    | "compute"
    | "camera"
    | "router"
    | "switch"
    | "battery"
    | "power_supply"
    | "fan"
    | "sensor"
    | "relay"
    | "enclosure"
    | "other";

  quantity: number;

  dimensions_mm: {
    width: number;
    height: number;
    depth: number;
  };

  weight_kg?: number;

  input_voltage?: {
    min_v: number;
    max_v: number;
    nominal_v?: number;
    type: "DC" | "AC" | "PoE" | "USB" | "unknown";
  };

  output_voltage?: {
    nominal_v: number;
    type: "DC" | "AC" | "PoE" | "unknown";
  };

  max_power_w?: number;
  /** Rated DC output (W) for power supplies — not self-consumption. */
  output_power_w?: number;
  typical_power_w?: number;

  poe_required?: boolean;
  poe_class?: string;
  poe_power_w?: number;

  poe_budget_w?: number;
  port_count?: number;

  battery_capacity_wh?: number;

  operating_temp_c?: {
    min: number;
    max: number;
  };

  ip_rating?: string;
  nema_rating?: string;

  mounting?: "DIN rail" | "panel" | "wall" | "rack" | "adhesive" | "unknown";

  ports?: string[];

  notes?: string[];

  source_url?: string;

  /** Set by extraction layer — not used in rules math */
  extraction_confidence?: "high" | "medium" | "low";
  extraction_fields_missing?: string[];
};
```

### Project

```ts
type Project = {
  id: string;
  name: string;

  enclosure: {
    width_mm: number;
    height_mm: number;
    depth_mm: number;
    material?: string;
    sealed?: boolean;
    has_fan?: boolean;
    has_vents?: boolean;
  };

  environment: {
    location_type: "indoor" | "outdoor" | "vehicle" | "industrial" | "unknown";
    min_temp_c: number;
    max_temp_c: number;
    sun_exposure?: "none" | "partial" | "direct" | "unknown";
    humidity?: "low" | "medium" | "high" | "unknown";
  };

  requirements: {
    desired_backup_runtime_hours?: number;
    service_clearance_mm?: number;
    preferred_mounting?: string[];
  };

  components: Component[];
};
```

### Analysis result

```ts
type AnalysisResult = {
  buildability_score: number;

  summary: {
    status: "good" | "caution" | "high_risk" | "not_recommended";
    headline: string;
  };

  power: {
    total_typical_w: number;
    total_max_w: number;
    warnings: Warning[];
  };

  poe: {
    required_poe_w: number;
    available_poe_w: number;
    port_count_required: number;
    port_count_available: number;
    warnings: Warning[];
  };

  battery: {
    capacity_wh: number;
    estimated_runtime_hours_typical: number;
    estimated_runtime_hours_max: number;
    desired_runtime_hours?: number;
    warnings: Warning[];
  };

  physical_fit: {
    enclosure_volume_cm3: number;
    component_volume_cm3: number;
    utilization_percent: number;
    warnings: Warning[];
  };

  environment: {
    min_component_temp_c: number;
    max_component_temp_c: number;
    project_min_temp_c: number;
    project_max_temp_c: number;
    warnings: Warning[];
  };

  thermal: {
    estimated_heat_load_w: number;
    risk: "low" | "medium" | "high";
    warnings: Warning[];
  };

  wiring: {
    recommendations: string[];
    missing_items: string[];
  };

  layout: {
    zones: LayoutZone[];
  };

  all_warnings: Warning[];
};
```

### Warning

```ts
type Warning = {
  code: string;
  severity: "info" | "warning" | "critical";
  title: string;
  message: string;
  affected_components?: string[];
};
```

### Layout zone

```ts
type LayoutZone = {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  components: string[];
  notes?: string[];
};
```

---

## Deterministic rules

The analysis engine should run these checks before AI is called.

### 1. Physical volume check

Calculate:

```text
enclosure_volume = width * height * depth
component_volume = sum(component width * height * depth * quantity)
utilization = component_volume / enclosure_volume
```

Suggested warnings:

- Under 35% utilization: likely okay
- 35–55%: caution; check service clearance and wiring space
- Above 55%: high risk
- Above 70%: not recommended without detailed CAD

Important: volume fit does not guarantee physical fit. Say this clearly.

### 2. Power budget

Calculate:

```text
total_typical_w = sum(typical_power_w * quantity)
total_max_w = sum(max_power_w * quantity)
```

Warn if:

- Missing power data
- Total load exceeds available power supply
- Component input voltage does not match any available output voltage
- Multiple voltage rails are needed

### 3. PoE budget

Calculate:

```text
required_poe_w = sum(poe_power_w for PoE components)
available_poe_w = sum(poe_budget_w for PoE switches)
required_ports = count(PoE devices)
available_ports = switch port count
```

Warn if:

- Required PoE watts exceed available budget
- Required ports exceed available ports
- Camera IR/night mode may increase draw
- PoE standard unknown

### 4. Battery runtime

Calculate:

```text
runtime_typical = battery_capacity_wh / total_typical_w * 0.85
runtime_max = battery_capacity_wh / total_max_w * 0.85
```

Use 85% as a simple efficiency assumption.

Warn if:

- Runtime is below desired backup runtime
- Battery operating temperature is outside environment range
- Battery type/spec is unknown
- Load exceeds battery output rating

### 5. Temperature compatibility

For each component:

```text
if project_min_temp < component_min_temp: cold risk
if project_max_temp > component_max_temp: heat risk
```

Warn if:

- Any component is not rated for the environment
- Outdoor/direct sun is selected and max ambient is high
- Battery has narrower temp range than electronics
- Router/camera/Jetson operating ranges are unknown

### 6. Thermal risk

Simple heuristic:

```text
heat_load = total_typical_w
```

Risk:

- Less than 25W: low
- 25–75W: medium
- Above 75W: high in sealed enclosure
- Any sealed outdoor enclosure above 50W should get a caution
- Direct sun should increase severity

Warn:

- Passive sealed enclosure may trap heat
- Add fan, vents, heat sink, or climate-rated enclosure
- Validate with real thermal testing

### 7. Wiring recommendations

Generate deterministic recommendations based on component categories:

- Put battery/power supply low in enclosure
- Separate power wiring from data wiring where practical
- Leave service clearance near Jetson/router ports
- Add cable glands for external camera/network/power entry
- Add surge protection for outdoor Ethernet/camera runs
- Use fuse/breaker on battery output
- Label DC voltage rails
- Verify grounding/bonding strategy
- Use strain relief for external cables
- Consider DIN rail for switch/router/power modules if supported

---

## Buildability score

Start at 100.

Subtract:

- Critical warning: -20
- Warning: -8
- Missing important spec: -5
- High physical utilization: -10
- PoE shortfall: -20
- Battery runtime miss: -15
- Temperature mismatch: -15
- High thermal risk: -15
- Voltage mismatch: -20

Clamp between 0 and 100.

Suggested statuses:

- 85–100: Good
- 65–84: Caution
- 40–64: High risk
- Under 40: Not recommended

---

## AI behavior rules

Two AI phases — **extraction** and **report** — with different rules.

### Extraction AI (per product link)

**Should:**

- Read available page content (fetched HTML, PDF text, or user-pasted spec)
- Map fields into `Component` schema
- Set `source_url`, `extraction_confidence`, `extraction_fields_missing`
- Prefer datasheet numbers over marketing blurbs
- Leave fields **omitted** when not found (do not guess dimensions or temps)

**Should not:**

- Invent certifications, IP/NEMA ratings, or operating temps
- Treat “up to X W” as typical draw without labeling assumption in `notes`

### Report AI (after analyze)

The AI should act like a practical hardware systems reviewer.

### The report AI should

- Explain deterministic results clearly
- Identify likely gotchas
- Give practical wiring/layout recommendations
- Ask for missing specs when needed
- Be conservative with safety-critical claims
- Distinguish between calculated facts and assumptions
- Produce a clean build packet

### The report AI should not

- Invent missing dimensions
- Invent operating temperature ranges
- Invent certifications
- Claim a design is safe or certified
- Pretend to run real CFD thermal analysis
- Pretend to generate production-ready CAD
- Give dangerous electrical instructions as final authority
- Hide uncertainty

Use language like:

- “Preliminary risk”
- “Needs verification”
- “Assumption”
- “Recommended for engineering review”
- “Not enough data to confirm”

Avoid language like:

- “Certified safe”
- “Guaranteed compatible”
- “Approved for production”
- “Will not overheat”

---

## AI prompt template — spec extraction (per link)

```text
You are BoxBrain's component spec extractor.

Input: a product page URL and optional page text / datasheet excerpt.

Output: one JSON object matching the BoxBrain Component schema.

Rules:
- Only include fields you can support from the provided text.
- List unsupported fields in extraction_fields_missing.
- Set extraction_confidence: high | medium | low.
- typical_power_w vs max_power_w: use datasheet values; if only "max" is listed, set max_power_w and leave typical_power_w null.
- For power_supply: set output_power_w to rated DC output watts, not idle draw.
- Do not invent operating temperature or IP ratings.

Return valid JSON only.
```

## AI prompt template — design report

Use this after deterministic analysis is complete.

```text
You are BoxBrain, a preliminary hardware assembly design-review copilot.

You are given:
1. The user's project constraints
2. A structured component list
3. Deterministic analysis results from the rules engine

Your job:
- Summarize whether this hardware assembly is likely buildable
- Explain the main compatibility risks
- Explain power, PoE, battery, physical fit, thermal, and environment issues
- Provide practical wiring and layout recommendations
- Identify missing specs or assumptions
- Provide a final verdict

Important rules:
- Do not invent specifications.
- Do not claim the design is certified or production-ready.
- Do not override deterministic calculations.
- Clearly separate facts, assumptions, and recommendations.
- Use concise, practical language for hardware integrators.

Return:
1. Executive summary
2. Top risks
3. Compatibility analysis
4. Wiring recommendations
5. Layout recommendations
6. Missing information
7. Final verdict
```

---

## Primary demo: Indoor Edge AI kiosk (live)

**Story:** A retail or campus team is stuffing a **mini PC, touch display, receipt printer, PoE camera, PoE switch, and UPS** into a **wall-mount enclosure** for a self-service kiosk.

**Why this demo (vs LPR):** Indoor, different failure modes (display heat, USB power, shallow depth, UPS ride-through vs 4h outdoor battery), and parts are easy to find on public product pages.

**Example link set** (replace with real URLs your team validates before demo):

| Role | Example search / vendor |
|------|-------------------------|
| Compute | Intel NUC / Lenovo ThinkCentre Tiny |
| Display | Elo / LG open-frame touch 15" |
| Printer | Star TSP143III or similar USB thermal |
| Camera | Axis / Hanwha indoor PoE dome |
| Switch | 8-port PoE+ desktop switch |
| UPS | APC Back-UPS 425–600 VA |

**Enclosure sketch for demo constraints:**

```text
500mm H x 400mm W x 200mm D — indoor, vented, no direct sun
Ambient 10°C – 35°C
UPS ride-through target: 30 minutes
```

**Expected issue themes** (once real specs are extracted):

- Volume tight with display + PC + UPS
- USB printer power from PC vs powered hub
- PoE budget for camera + switch uplink
- Heat from display + PC in shallow box
- Service clearance for display cables and printer paper path

**Demo script:**

1. Paste 5–6 links → Extract → show spec table with confidence badges  
2. User confirms enclosure constraints → Analyze  
3. Show score + top warnings + layout zones  
4. Generate report packet  

---

## Backup demo: Outdoor LPR pedestal (dev & fallback only)

> Use only if live extraction fails. Implemented as `getBackupDemoProject()` in `@boxbrain/core` for tests. **Do not present this as the product story.**

### Project

```json
{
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
  }
}
```

### Components

```json
[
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
    "mounting": "panel",
    "ports": ["ethernet", "usb", "dc_input"],
    "notes": ["Requires airflow under sustained AI workloads"]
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
    "mounting": "wall",
    "ports": ["ethernet"],
    "notes": ["IR/night mode may increase power draw"]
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
    "mounting": "DIN rail",
    "ports": ["ethernet", "sim", "antenna", "dc_input"]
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
    "mounting": "DIN rail",
    "ports": ["ethernet", "poe", "dc_input"]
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
    "mounting": "panel",
    "notes": ["Battery temperature range is often narrower than electronics"]
  },
  {
    "id": "power-supply",
    "name": "48V DIN Rail Power Supply",
    "category": "power_supply",
    "quantity": 1,
    "dimensions_mm": { "width": 125, "height": 125, "depth": 65 },
    "input_voltage": { "min_v": 100, "max_v": 240, "nominal_v": 120, "type": "AC" },
    "output_voltage": { "nominal_v": 48, "type": "DC" },
    "output_power_w": 150,
    "typical_power_w": 5,
    "max_power_w": 10,
    "operating_temp_c": { "min": -25, "max": 70 },
    "mounting": "DIN rail",
    "ports": ["ac_input", "dc_output"]
  }
]
```

Expected demo warnings:

- Battery likely does not meet 4-hour runtime.
- Battery minimum temperature is too high for -10°C environment.
- Sealed outdoor enclosure with direct sun and high heat load is thermal risk.
- 12V battery does not directly power 48V PoE switch without conversion/inverter architecture.
- PoE budget is close but probably acceptable for two 25W cameras on a 60W switch.
- Need power architecture clarification: AC input, 48V rail, 12V rail, DC-DC converters.
- Need surge protection and proper grounding for outdoor camera/network runs.

---

## Layout logic

For hackathon, use a simple 2D layout, not real CAD.

Recommended zones:

- **Bottom zone:** battery, power supply
- **Middle zone:** Jetson, router
- **Side zone:** PoE switch and cable management
- **Top/edge zone:** external camera/network cable entry
- **Airflow path:** bottom-to-top or side-to-side
- **Service clearance:** leave space around Jetson/router ports

Simple visualization is acceptable:

- Enclosure rectangle
- Component boxes
- Labels
- Cable lines
- Warning icons
- Airflow arrows

The layout does not need to be physically perfect. It should communicate a reasonable concept.

---

## UI sections

Recommended app layout:

1. Header
   - Product name: BoxBrain
   - Tagline: “Know if your hardware build works before opening CAD.”

2. Left panel
   - Project constraints
   - Component list
   - Analyze button

3. Main dashboard
   - Buildability score
   - Verdict badge
   - Top warnings
   - Layout diagram

4. Detail tabs
   - Specs
   - Power
   - PoE
   - Battery
   - Thermal
   - Wiring
   - Report

---

## Example final verdict language (kiosk-shaped)

```text
Preliminary verdict: Caution (72/100) — likely prototypeable with layout and power fixes.

Extracted specs suggest the mini PC and UPS fit by volume, but the open-frame display depth and printer service clearance need verification in CAD. PoE budget appears sufficient for one camera at typical draw; confirm switch headroom if you add a second camera later.

The UPS may not meet the 30-minute ride-through target at peak PC + display load — verify against the UPS vendor runtime chart at your actual wattage.

Do not treat this as production-ready until thermal/airflow around the display, AC grounding, and kiosk cable strain relief are reviewed by a qualified installer.
```

---

## Hackathon success criteria

The demo succeeds if the judges/users understand this in under 60 seconds:

1. User pastes **real product links** (not a canned cart).
2. BoxBrain **extracts specs** and shows what it knows vs what is missing.
3. Deterministic checks find **real compatibility issues** on those specs.
4. The report gives **practical next steps** without faking certifications.
5. They could paste **their** links next and get the same pipeline.

The demo should make people say:

> “I would paste my vendor links before ordering parts or opening CAD.”

---

## Product name

Current name:

**BoxBrain**

Tagline options:

- “Know if your hardware build works before opening CAD.”
- “Paste hardware links. Catch design problems early.”
- “Pre-CAD design review for hardware assemblies.”
- “Find fit, power, thermal, and wiring issues before you build.”
- “Your AI copilot for what goes inside the box.”

---

## Future roadmap after hackathon

### V1

- Better product spec extraction from URLs/PDFs
- Component library
- Saved projects
- Markdown/PDF export
- More deterministic rules
- Simple 2D layout editor

### V2

- CAD model ingestion
- STEP/STL layout export
- Vendor part database integrations
- More advanced thermal heuristics
- Real bill of materials
- Installer packet generation
- Collaboration/comments

### V3

- Integration with EPLAN/SOLIDWORKS/Fusion/Onshape
- Real simulation handoff
- Compliance checklist
- Cost optimization
- Alternative component recommendations
- Automated enclosure selection

---

## Important principle

The hackathon product should optimize for **trust**, not magic.

A pretty render is nice, but the real value is:

- Extract specs
- Check compatibility
- Explain risks
- Recommend next steps
- Save engineering time

Build that first.
