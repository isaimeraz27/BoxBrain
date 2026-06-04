# BoxBrain Design Review Packet

| Field | Value |
| --- | --- |
| **Project** | Outdoor LPR Pedestal |
| **Project ID** | `demo-lpr-pedestal` |
| **Generated** | 2026-06-04 |
| **Buildability score** | 52 / 100 |
| **Status** | High risk |

## Enclosure & environment

| Constraint | Value |
| --- | --- |
| Enclosure (W × H × D) | 400 mm × 600 mm × 250 mm |
| Material | powder-coated steel |
| Sealed | Yes |
| Fan / vents | None |
| Location | outdoor |
| Ambient range | -10°C to 45°C |
| Sun exposure | direct |
| Humidity | high |
| Desired backup runtime | 4 h |
| Service clearance | 50 mm |

> **Headline:** Volume fit is plausible, but power architecture, battery runtime, cold-weather battery rating, and sealed outdoor thermal load need engineering review before prototype sign-off.

---

## Executive summary

This outdoor LPR pedestal assembly combines edge AI (Jetson), two PoE LPR cameras, an industrial LTE router, a 4-port PoE switch, 12 V backup battery, and a 48 V DIN power supply inside a sealed steel enclosure. Deterministic checks show **acceptable PoE headroom** for two cameras at max draw on a 60 W switch, but **battery runtime falls short of the 4-hour goal**, the **backup battery is not rated below 0°C** while the site allows **-10°C**, and **thermal risk is high** in a sealed enclosure with direct sun and ~55 W typical internal heat.

The largest integration gap is **power architecture**: the PoE switch expects a **48 V DC rail** while the backup battery is **12 V**. A verified boost converter, dual-rail UPS, or 48 V battery system must be specified before treating the design as buildable.

---

## Component specifications

_Table sourced from project component list — not AI-generated._

| Component | Category | Qty | Dimensions (W×H×D mm) | Input / output | Typical W | Max W | PoE | Operating temp |
| --- | --- | ---: | --- | --- | ---: | ---: | --- | --- |
| NVIDIA Jetson Edge AI Computer | compute | 1 | 100 × 70 × 50 | 9–20 V DC (12 V nom) | 25 | 60 | — | -25°C to 80°C |
| PoE LPR Camera | camera | 2 | 95 × 95 × 230 | 44–57 V PoE (48 V nom) | 12 | 25 | Yes (25 W) | -30°C to 60°C |
| Industrial LTE Router | router | 1 | 115 × 95 × 35 | 9–36 V DC (12 V nom) | 8 | 15 | — | -20°C to 65°C |
| 4-Port Industrial PoE Switch | switch | 1 | 145 × 120 × 45 | 48–56 V DC (54 V nom) | 10 | 15 | — | -40°C to 75°C |
| 12V Backup Battery | battery | 1 | 180 × 165 × 75 | 12 V DC out | — | — | — | 0°C to 45°C |
| 48V DIN Rail Power Supply | power_supply | 1 | 125 × 125 × 65 | 100–240 V AC | 5 | 10 | — | -25°C to 70°C |

---

# Analysis results

_Numbers and tables below are from the deterministic rules engine (AnalysisResult JSON)._

## Power budget

| Metric | Value |
| --- | ---: |
| Total typical load | 55 W |
| Total maximum load | 115 W |

### Power warnings

- **Warning**: **48 V rail required for PoE switch** — PoE switch input is 48–56 V DC; backup battery is 12 V. Specify DC-DC boost or alternate UPS architecture. _(affects: poe-switch, battery)_
- **Warning**: **Missing 12 V regulation detail for Jetson/router** — Confirm fused 12 V distribution from battery or supply auxiliary output.

## PoE budget

| Metric | Value |
| --- | ---: |
| Required PoE power | 50 W |
| Available PoE budget | 60 W |
| PoE ports required | 2 |
| PoE ports available | 4 |
| Headroom (available − required) | 10 W |

### PoE warnings

- Info: **Night/IR draw margin** — Cameras may exceed typical 12 W per unit in IR mode; budget headroom is modest at max draw.

## Battery runtime

| Metric | Value |
| --- | ---: |
| Battery capacity | 120 Wh |
| Estimated runtime (typical load) | 1.85 h |
| Estimated runtime (max load) | 0.89 h |
| Desired backup runtime | 4 h |

_Runtime assumes ~85% round-trip efficiency (rules engine default)._

### Battery warnings

- **CRITICAL**: **Backup runtime below requirement** — Estimated 1.85 h typical vs 4 h desired; increase capacity or reduce load.
- **CRITICAL**: **Battery cold rating** — Battery minimum operating temp is 0°C; project minimum is -10°C.

## Physical fit (volume heuristic)

| Metric | Value |
| --- | ---: |
| Enclosure volume | 60,000 cm³ |
| Component volume (sum) | 28,420 cm³ |
| Utilization | 47.4% |

> Volume utilization does **not** guarantee physical fit, wiring space, or service clearance. Confirm with CAD or mock-up.

### Fit warnings

- **Warning**: **Moderate volume utilization** — Above 35%; verify DIN rail depth, camera cable bend radius, and 50 mm service clearance.

## Environment & thermal

| Metric | Value |
| --- | ---: |
| Project ambient range | -10°C to 45°C |
| Narrowest component min temp | 0°C |
| Narrowest component max temp | 45°C |
| Estimated heat load (typical) | 55 W |
| Thermal risk (heuristic) | **high** |

### Environment warnings

- **CRITICAL**: **Battery temperature mismatch** — Battery not rated for -10°C ambient.

### Thermal warnings

- **CRITICAL**: **Sealed outdoor enclosure** — ~55 W typical heat in sealed steel with direct sun; add ventilation, fan, or climate-rated enclosure and plan validation testing.

---

## All warnings (reference)

- **CRITICAL**: **Backup runtime below requirement** — Estimated 1.85 h typical vs 4 h desired.
- **CRITICAL**: **Battery cold rating** — Battery minimum 0°C vs project -10°C.
- **CRITICAL**: **Sealed outdoor thermal load** — High heat risk; not CFD-validated.
- **Warning**: **48 V vs 12 V architecture** — PoE switch vs backup battery rail mismatch.
- **Warning**: **Moderate volume utilization** — Confirm clearance and routing in CAD.

---

## Risks & recommendations

### Top risks

- 12 V battery cannot directly feed 48 V PoE switch without a validated conversion path.
- 120 Wh battery cannot support 4 h at ~55 W typical load (even before conversion losses).
- Sealed pedestal in direct sun with ~55 W internal dissipation is a preliminary thermal failure mode without vents/fan.
- Battery chemistry may be unsafe or ineffective below 0°C; site minimum is -10°C.
- Outdoor Ethernet runs need surge protection and proper gland/strain relief — not yet in BOM.

### Recommendations

- Define a single-line diagram: AC in → 48 V PSU → PoE switch; 12 V branch for Jetson/router via DC-DC from 48 V or separate supply; battery on correct rail with charging logic.
- Increase backup energy (e.g. ≥260 Wh at 12 V) or reduce load if 4 h backup is mandatory.
- Select a battery or heated compartment rated for -10°C, or relocate battery indoors/heated zone.
- Add fan or vents plus sun shield; schedule thermal soak test before field deploy.
- Add fused outputs, labeled rails, cable glands, and surge protectors on camera/router WAN paths.

---

## Wiring & layout

### Deterministic wiring notes

_From rules engine — not AI-generated._

- Mount battery and 48 V PSU in lower zone; keep high-current runs short.
- Separate AC/DC power wiring from Ethernet where practical.
- Leave service clearance at Jetson and router port faces (≥50 mm).
- Add cable glands for external camera and WAN/antenna entries.
- Fuse battery output; label 12 V and 48 V rails.
- Verify bonding/grounding for outdoor metal enclosure.

#### Missing items (checklist)

- DC-DC boost 12 V → 48 V (or alternate UPS) — not in component list
- Surge protection for outdoor PoE/Ethernet
- Main fuse/breaker on battery feed
- Ground lug / bonding strap detail

### AI wiring guidance

Run **48 V** from the DIN supply to the PoE switch first; derive **12 V** for Jetson and router with an industrial DC-DC module sized for Jetson burst (≥60 W peak on the 12 V branch). Keep PoE homerun lengths short and use outdoor-rated Cat6 with drip loops below glands. Do not rely on the 12 V battery to back up the 48 V switch without a specified boost/charger — document transfer switch behavior.

### Layout zones

| Zone | Position (x, y) | Size (W×H) | Components | Notes |
| --- | --- | --- | --- | --- |
| Bottom | (20, 20) | 360 × 180 | battery, power-supply | Heavy items low; heat rises |
| Middle | (40, 210) | 320 × 200 | jetson, router | Service access to front ports |
| Side | (260, 210) | 120 × 280 | poe-switch | Short PoE home runs to gland plate |
| Top edge | (0, 0) | 400 × 40 | — | Cable entry / gland plate |

### AI layout guidance

Place the PoE switch on the same side as external camera glands to minimize bend radius on thick outdoor cable. Orient Jetson so its airflow path is not blocked by the battery; leave a vertical chimney gap above the middle zone. Reserve the top edge for glands only — no sealed heat trap behind the plate.

---

## Assumptions & open questions

### Compatibility analysis

PoE port count and budget appear sufficient for two 802.3at-class cameras at 25 W each. Electronics (except battery) broadly overlap the -10°C to 45°C project range on paper; the battery and sealed thermal design are the limiting factors. Volume sum suggests fit is possible but not proven for LPR camera depth external to the box.

### Assumptions

- Battery round-trip efficiency modeled at 85%.
- Camera PoE draw uses listed max 25 W × 2 for PoE totals.
- No additional loads (heater, lighting, I/O) included.
- Enclosure internal temp rise from sun not numerically modeled.

### Missing information

- DC-DC converter specs and efficiency on 48 V backup path
- AC mains input protection and enclosure IP/NEMA rating target
- Exact camera cable lengths and conduit path
- Jetson sustained vs burst duty cycle in production

---

## Final verdict

> **Preliminary verdict: High risk but prototypeable with changes.**
>
> The assembly can likely fit by volume, but do not treat as production-ready until power rails, backup runtime, cold-weather battery strategy, thermal management, and outdoor surge/grounding are engineered and reviewed by a qualified installer or EE.

---

## Disclaimer

BoxBrain provides **preliminary design-review guidance only**. Calculations and tables in this packet are produced from user-supplied specifications and heuristic rules; they are not a substitute for detailed electrical, mechanical, or thermal engineering analysis.

- This report does **not** certify safety, code compliance, or production readiness.
- Volume-fit checks do **not** guarantee physical fit, cable routing, or service access without detailed CAD.
- Thermal estimates are simplified heuristics, not CFD or field measurements.
- Missing or incorrect component data will affect results; verify all specs against manufacturer datasheets.

**Final designs should be reviewed by a qualified engineer or installer before ordering parts, fabrication, or deployment.**

Generated by BoxBrain — pre-CAD hardware assembly design review.
