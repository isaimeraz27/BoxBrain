# BoxBrain — Product Context for Hackathon Build

## One-liner

**BoxBrain turns hardware product links and enclosure constraints into a buildability report, compatibility check, wiring guidance, and concept layout before you waste time in CAD.**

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

This hackathon version should prove the core “aha” moment:

> “I pasted my parts and enclosure constraints, and BoxBrain found problems before I built the wrong thing.”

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

The first demo use case:

> Outdoor LPR pedestal with cameras, NVIDIA Jetson, router, PoE switch, backup battery, power supply, and enclosure.

However, the product should not be limited to outdoor enclosures long term. The broader category is:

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

Example:

```text
Project: Outdoor LPR Pedestal
Enclosure: 600mm H x 400mm W x 250mm D
Environment: Outdoor
Ambient range: -10°C to 45°C
Desired backup runtime: 4 hours
Notes: Needs two LPR cameras, edge AI compute, cellular router, PoE switch, and battery backup.
```

### Step 2 — Add components

User can add components by:

- Pasting a product link
- Pasting raw specs
- Selecting from demo sample components

For the hackathon, sample components are acceptable and encouraged.

Example components:

- NVIDIA Jetson Orin Nano
- 2x LPR PoE cameras
- Industrial LTE/5G router
- 4-port PoE switch
- 12V battery backup / UPS
- 48V power supply
- Outdoor enclosure
- Cooling fan

### Step 3 — Analyze

System performs deterministic checks first.

The AI should explain results, but it should not invent calculations. The backend/rules engine should calculate:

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

## MVP scope for 4–5 hour hackathon

The MVP must be demoable, not perfect.

### Must-have

- Project input form
- Component list using seeded components
- Enclosure dimension input
- Power budget calculation
- PoE budget calculation
- Battery runtime calculation
- Temperature compatibility check
- Simple buildability score
- AI-generated design review summary
- Basic internal layout visualization using boxes/SVG/HTML/CSS
- Clear warnings and recommendations

### Nice-to-have

- Paste product link and AI attempts spec extraction
- Export Markdown design packet
- Drag-and-drop layout
- Save/load demo project
- External product render mockup
- “Ask BoxBrain” chat for follow-up questions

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
| [`docs/API-CONTRACT.md`](docs/API-CONTRACT.md) | **Source of truth** for `/api/analyze`, `/api/demo`, `/api/report`, Supabase tables, and who owns what |
| `packages/core` (`@boxbrain/core`) | Person 2: Zod types, `analyze(project)`, `getDemoProject()`, warning codes |
| `docs/PERSON2-PLAN.md` | Person 2 implementation notes |

**Person 1** implements Next.js routes on Vercel exactly as in `API-CONTRACT.md` and imports `@boxbrain/core` — do not reimplement formulas in the UI.

**Person 2** changes types or scoring → update `API-CONTRACT.md` changelog and ping the channel.

**Person 3** calls `POST /api/report` with `{ project, result }` from analyze; never recalculates budgets.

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

- User can load sample LPR pedestal project
- User can click “Analyze”
- User sees a clean dashboard with results
- User can visually understand the proposed layout

### Person 2 — Rules engine + data model

Owns:

- Component schema
- Project schema
- Seed component library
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

### Person 3 — AI summarization + report generation

Owns:

- AI prompt design
- Structured output from AI
- Executive summary
- Wiring recommendations
- Risk explanation
- Final verdict
- Markdown export packet

Deliverables:

- AI converts analysis JSON into a polished report
- AI does not invent specs
- AI explains risks in practical language
- Exportable design packet works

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

The AI should act like a practical hardware systems reviewer.

### The AI should

- Explain deterministic results clearly
- Identify likely gotchas
- Give practical wiring/layout recommendations
- Ask for missing specs when needed
- Be conservative with safety-critical claims
- Distinguish between calculated facts and assumptions
- Produce a clean build packet

### The AI should not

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

## AI prompt template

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

## Demo seed project

Use this seed project for the hackathon demo.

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

## Example final verdict language

```text
Preliminary verdict: High risk but prototypeable with changes.

The selected components can likely fit inside the enclosure by volume, but the current design has three major risks: battery runtime, cold-weather battery operation, and thermal buildup in a sealed outdoor enclosure under direct sun.

The PoE budget appears acceptable for two cameras at maximum draw, but the power architecture is incomplete because the PoE switch requires a 48V rail while the backup battery is 12V. Add a verified DC-DC boost converter, inverter/UPS architecture, or use a battery system designed for the PoE switch input voltage.

Do not treat this as production-ready until the thermal design, power conversion, fusing, grounding, and outdoor cable-entry details are reviewed by a qualified engineer or installer.
```

---

## Hackathon success criteria

The demo succeeds if the judges/users understand this in under 60 seconds:

1. User has hardware parts and an enclosure idea.
2. BoxBrain analyzes the build before CAD.
3. It finds real compatibility issues.
4. It gives practical recommendations.
5. It produces a useful design-review packet.

The demo should make people say:

> “I would use this before ordering parts or asking an engineer to start CAD.”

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
