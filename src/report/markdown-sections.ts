import type {
  AIReport,
  AnalysisResult,
  Component,
  Project,
  Warning,
} from "../types/index.js";
import { DESIGN_PACKET_DISCLAIMER } from "./disclaimer.js";

function asMarkdownParagraph(value: string | string[]): string {
  if (typeof value === "string") return value;
  return value.map((line) => line.trim()).filter(Boolean).join("\n\n");
}

const STATUS_LABELS: Record<AnalysisResult["summary"]["status"], string> = {
  good: "Good",
  caution: "Caution",
  high_risk: "High risk",
  not_recommended: "Not recommended",
};

function formatMm(n: number): string {
  return `${n} mm`;
}

function formatDims(c: Component): string {
  const d = c.dimensions_mm;
  return `${d.width} × ${d.height} × ${d.depth}`;
}

function formatVoltage(c: Component): string {
  if (c.input_voltage) {
    const v = c.input_voltage;
    const nom = v.nominal_v != null ? ` (${v.nominal_v} V nom)` : "";
    return `${v.min_v}–${v.max_v} V ${v.type}${nom}`;
  }
  if (c.output_voltage) {
    return `${c.output_voltage.nominal_v} V ${c.output_voltage.type} out`;
  }
  return "—";
}

function formatTempRange(c: Component): string {
  if (!c.operating_temp_c) return "—";
  return `${c.operating_temp_c.min}°C to ${c.operating_temp_c.max}°C`;
}

function warningBullets(warnings: Warning[]): string {
  if (warnings.length === 0) {
    return "_No warnings in this category._\n";
  }
  return warnings
    .map((w) => {
      const sev =
        w.severity === "critical"
          ? "**CRITICAL**"
          : w.severity === "warning"
            ? "**Warning**"
            : "Info";
      const comps =
        w.affected_components?.length
          ? ` _(affects: ${w.affected_components.join(", ")})_`
          : "";
      return `- ${sev}: **${w.title}** — ${w.message}${comps}`;
    })
    .join("\n");
}

export function coverSection(
  project: Project,
  analysis: AnalysisResult,
  generatedAt: Date = new Date(),
): string {
  const enc = project.enclosure;
  const env = project.environment;
  const status = STATUS_LABELS[analysis.summary.status];
  const dateStr = generatedAt.toISOString().slice(0, 10);

  const lines = [
    `# BoxBrain Design Review Packet`,
    ``,
    `| Field | Value |`,
    `| --- | --- |`,
    `| **Project** | ${project.name} |`,
    `| **Project ID** | \`${project.id}\` |`,
    `| **Generated** | ${dateStr} |`,
    `| **Buildability score** | ${analysis.buildability_score} / 100 |`,
    `| **Status** | ${status} |`,
    ``,
    `## Enclosure & environment`,
    ``,
    `| Constraint | Value |`,
    `| --- | --- |`,
    `| Enclosure (W × H × D) | ${formatMm(enc.width_mm)} × ${formatMm(enc.height_mm)} × ${formatMm(enc.depth_mm)} |`,
    `| Material | ${enc.material ?? "—"} |`,
    `| Sealed | ${enc.sealed === true ? "Yes" : enc.sealed === false ? "No" : "—"} |`,
    `| Fan / vents | ${enc.has_fan ? "Fan" : ""}${enc.has_fan && enc.has_vents ? ", " : ""}${enc.has_vents ? "Vents" : ""}${!enc.has_fan && !enc.has_vents ? "None" : ""} |`,
    `| Location | ${env.location_type} |`,
    `| Ambient range | ${env.min_temp_c}°C to ${env.max_temp_c}°C |`,
    `| Sun exposure | ${env.sun_exposure ?? "—"} |`,
    `| Humidity | ${env.humidity ?? "—"} |`,
  ];

  const req = project.requirements;
  if (req.desired_backup_runtime_hours != null) {
    lines.push(
      `| Desired backup runtime | ${req.desired_backup_runtime_hours} h |`,
    );
  }
  if (req.service_clearance_mm != null) {
    lines.push(`| Service clearance | ${req.service_clearance_mm} mm |`);
  }

  lines.push(
    ``,
    `> **Headline:** ${analysis.summary.headline}`,
    ``,
  );

  return lines.join("\n");
}

export function executiveSummarySection(aiReport: AIReport): string {
  return [
    `## Executive summary`,
    ``,
    aiReport.executive_summary.trim(),
    ``,
  ].join("\n");
}

export function componentTableSection(project: Project): string {
  const rows = project.components.map((c) => {
    const typ = c.typical_power_w != null ? String(c.typical_power_w) : "—";
    const max = c.max_power_w != null ? String(c.max_power_w) : "—";
    const poe = c.poe_required
      ? `Yes (${c.poe_power_w ?? "?"} W)`
      : c.poe_power_w != null
        ? String(c.poe_power_w)
        : "—";
    return `| ${c.name} | ${c.category} | ${c.quantity} | ${formatDims(c)} | ${formatVoltage(c)} | ${typ} | ${max} | ${poe} | ${formatTempRange(c)} |`;
  });

  return [
    `## Component specifications`,
    ``,
    `_Table sourced from project component list — not AI-generated._`,
    ``,
    `| Component | Category | Qty | Dimensions (W×H×D mm) | Input / output | Typical W | Max W | PoE | Operating temp |`,
    `| --- | --- | ---: | --- | --- | ---: | ---: | --- | --- |`,
    ...rows,
    ``,
  ].join("\n");
}

export function powerTableSection(analysis: AnalysisResult): string {
  const p = analysis.power;
  return [
    `## Power budget`,
    ``,
    `| Metric | Value |`,
    `| --- | ---: |`,
    `| Total typical load | ${p.total_typical_w} W |`,
    `| Total maximum load | ${p.total_max_w} W |`,
    ``,
    `### Power warnings`,
    ``,
    warningBullets(p.warnings),
    ``,
  ].join("\n");
}

export function poeTableSection(analysis: AnalysisResult): string {
  const poe = analysis.poe;
  return [
    `## PoE budget`,
    ``,
    `| Metric | Value |`,
    `| --- | ---: |`,
    `| Required PoE power | ${poe.required_poe_w} W |`,
    `| Available PoE budget | ${poe.available_poe_w} W |`,
    `| PoE ports required | ${poe.port_count_required} |`,
    `| PoE ports available | ${poe.port_count_available} |`,
    `| Headroom (available − required) | ${poe.available_poe_w - poe.required_poe_w} W |`,
    ``,
    `### PoE warnings`,
    ``,
    warningBullets(poe.warnings),
    ``,
  ].join("\n");
}

export function batteryTableSection(analysis: AnalysisResult): string {
  const b = analysis.battery;
  const desired =
    b.desired_runtime_hours != null
      ? `${b.desired_runtime_hours} h`
      : "—";
  return [
    `## Battery runtime`,
    ``,
    `| Metric | Value |`,
    `| --- | ---: |`,
    `| Battery capacity | ${b.capacity_wh} Wh |`,
    `| Estimated runtime (typical load) | ${b.estimated_runtime_hours_typical.toFixed(2)} h |`,
    `| Estimated runtime (max load) | ${b.estimated_runtime_hours_max.toFixed(2)} h |`,
    `| Desired backup runtime | ${desired} |`,
    ``,
    `_Runtime assumes ~85% round-trip efficiency (rules engine default)._`,
    ``,
    `### Battery warnings`,
    ``,
    warningBullets(b.warnings),
    ``,
  ].join("\n");
}

export function physicalFitTableSection(analysis: AnalysisResult): string {
  const f = analysis.physical_fit;
  return [
    `## Physical fit (volume heuristic)`,
    ``,
    `| Metric | Value |`,
    `| --- | ---: |`,
    `| Enclosure volume | ${f.enclosure_volume_cm3.toLocaleString()} cm³ |`,
    `| Component volume (sum) | ${f.component_volume_cm3.toLocaleString()} cm³ |`,
    `| Utilization | ${f.utilization_percent.toFixed(1)}% |`,
    ``,
    `> Volume utilization does **not** guarantee physical fit, wiring space, or service clearance. Confirm with CAD or mock-up.`,
    ``,
    `### Fit warnings`,
    ``,
    warningBullets(f.warnings),
    ``,
  ].join("\n");
}

export function environmentThermalSection(analysis: AnalysisResult): string {
  const e = analysis.environment;
  const t = analysis.thermal;
  return [
    `## Environment & thermal`,
    ``,
    `| Metric | Value |`,
    `| --- | ---: |`,
    `| Project ambient range | ${e.project_min_temp_c}°C to ${e.project_max_temp_c}°C |`,
    `| Narrowest component min temp | ${e.min_component_temp_c}°C |`,
    `| Narrowest component max temp | ${e.max_component_temp_c}°C |`,
    `| Estimated heat load (typical) | ${t.estimated_heat_load_w} W |`,
    `| Thermal risk (heuristic) | **${t.risk}** |`,
    ``,
    `### Environment warnings`,
    ``,
    warningBullets(e.warnings),
    ``,
    `### Thermal warnings`,
    ``,
    warningBullets(t.warnings),
    ``,
  ].join("\n");
}

export function risksAndRecommendationsSection(aiReport: AIReport): string {
  const risks =
    aiReport.top_risks.length > 0
      ? aiReport.top_risks
          .map(
            (r) =>
              `- **${r.rank}. ${r.title}** — ${r.explanation}` +
              (r.warning_codes.length
                ? ` _(codes: ${r.warning_codes.join(", ")})_`
                : ""),
          )
          .join("\n")
      : "_No risks listed._";

  const sectionRecs = [
    aiReport.sections.compatibility.recommendations,
    aiReport.sections.power.recommendations,
    aiReport.sections.poe.recommendations,
    aiReport.sections.battery.recommendations,
    aiReport.sections.thermal.recommendations,
    aiReport.sections.environment.recommendations,
  ]
    .flatMap((r) => r ?? [])
    .filter(Boolean);

  const recs =
    sectionRecs.length > 0
      ? sectionRecs.map((r) => `- ${r}`).join("\n")
      : "_No section recommendations listed._";

  return [
    `## Risks & recommendations`,
    ``,
    `### Top risks`,
    ``,
    risks,
    ``,
    `### Recommendations`,
    ``,
    recs,
    ``,
  ].join("\n");
}

export function wiringAndLayoutSection(
  _project: Project,
  analysis: AnalysisResult,
  aiReport: AIReport,
): string {
  const wiringRecs = analysis.wiring.recommendations;
  const missing = analysis.wiring.missing_items;

  const deterministicRecs =
    wiringRecs.length > 0
      ? wiringRecs.map((r) => `- ${r}`).join("\n")
      : "_None._";

  const missingItems =
    missing.length > 0 ? missing.map((m) => `- ${m}`).join("\n") : "_None._";

  const zones = analysis.layout.zones;
  const zoneTable =
    zones.length > 0
      ? [
          `| Zone | Position (x, y) | Size (W×H) | Components | Notes |`,
          `| --- | --- | --- | --- | --- |`,
          ...zones.map((z) => {
            const notes = z.notes?.join("; ") ?? "—";
            return `| ${z.name} | (${z.x}, ${z.y}) | ${z.width} × ${z.height} | ${z.components.join(", ")} | ${notes} |`;
          }),
        ].join("\n")
      : "_No layout zones defined._";

  return [
    `## Wiring & layout`,
    ``,
    `### Deterministic wiring notes`,
    ``,
    `_From rules engine — not AI-generated._`,
    ``,
    deterministicRecs,
    ``,
    `#### Missing items (checklist)`,
    ``,
    missingItems,
    ``,
    `### AI wiring guidance`,
    ``,
    asMarkdownParagraph(aiReport.wiring_recommendations).trim(),
    ``,
    `### Layout zones`,
    ``,
    zoneTable,
    ``,
    `### AI layout guidance`,
    ``,
    asMarkdownParagraph(aiReport.layout_recommendations).trim(),
    ``,
  ].join("\n");
}

export function assumptionsAndOpenQuestionsSection(aiReport: AIReport): string {
  const assumptions =
    aiReport.assumptions.length > 0
      ? aiReport.assumptions.map((a) => `- ${a}`).join("\n")
      : "_None listed._";

  const missing =
    aiReport.missing_information.length > 0
      ? aiReport.missing_information.map((m) => `- ${m}`).join("\n")
      : "_None listed._";

  const openQuestions =
    aiReport.open_questions.length > 0
      ? aiReport.open_questions.map((q) => `- ${q}`).join("\n")
      : "_None listed._";

  const compatibilitySections = [
    aiReport.sections.compatibility,
    aiReport.sections.power,
    aiReport.sections.poe,
    aiReport.sections.battery,
    aiReport.sections.thermal,
    aiReport.sections.environment,
  ]
    .map((s) => `#### ${s.title}\n\n${s.summary}\n\n${s.key_findings.map((f) => `- ${f}`).join("\n")}`)
    .join("\n\n");

  return [
    `## Assumptions & open questions`,
    ``,
    `### Compatibility & analysis narrative`,
    ``,
    compatibilitySections.trim() || "_No compatibility narrative provided._",
    ``,
    `### Assumptions`,
    ``,
    assumptions,
    ``,
    `### Missing information`,
    ``,
    missing,
    ``,
    `### Open questions`,
    ``,
    openQuestions,
    ``,
  ].join("\n");
}

export function verdictSection(aiReport: AIReport): string {
  const headline = aiReport.verdict.headline.trim();
  const body = aiReport.disclaimer.trim().replace(/\n/g, "\n> ");
  return [
    `## Final verdict`,
    ``,
    `> **${headline}**`,
    `>`,
    `> _Confidence: ${aiReport.verdict.confidence} · Status: ${aiReport.verdict.status}_`,
    `>`,
    `> ${body}`,
    ``,
  ].join("\n");
}

export function disclaimerSection(): string {
  return `${DESIGN_PACKET_DISCLAIMER}\n`;
}

/** All deterministic analysis tables grouped for export. */
export function analysisTablesSection(analysis: AnalysisResult): string {
  return [
    `# Analysis results`,
    ``,
    `_Numbers and tables below are from the deterministic rules engine (AnalysisResult JSON)._`,
    ``,
    powerTableSection(analysis),
    poeTableSection(analysis),
    batteryTableSection(analysis),
    physicalFitTableSection(analysis),
    environmentThermalSection(analysis),
  ].join("\n");
}

/** Aggregate critical/warning items from analysis for optional summary block. */
export function allWarningsSection(analysis: AnalysisResult): string {
  if (analysis.all_warnings.length === 0) {
    return "";
  }
  return [
    `## All warnings (reference)`,
    ``,
    warningBullets(analysis.all_warnings),
    ``,
  ].join("\n");
}
