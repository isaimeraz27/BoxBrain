import React from "react";
import type {
  AnalysisResult,
  Component,
  Project,
  Warning,
} from "../types";
import { SEVERITY_META, CATEGORY_META } from "../ui";

type TabKey =
  | "specs"
  | "power"
  | "poe"
  | "battery"
  | "thermal"
  | "wiring"
  | "report";

const TABS: { key: TabKey; label: string }[] = [
  { key: "specs", label: "Specs" },
  { key: "power", label: "Power" },
  { key: "poe", label: "PoE" },
  { key: "battery", label: "Battery" },
  { key: "thermal", label: "Thermal" },
  { key: "wiring", label: "Wiring" },
  { key: "report", label: "Report" },
];

const DASH = "—";

function fmt(value: number | undefined | null, suffix = ""): string {
  if (value === undefined || value === null || Number.isNaN(value)) return DASH;
  const rounded = Math.round(value * 100) / 100;
  return `${rounded}${suffix}`;
}

/* ----------------------------- shared helpers ----------------------------- */

function WarningList({ warnings }: { warnings?: Warning[] }): React.JSX.Element {
  if (!warnings || warnings.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
        No warnings.
      </div>
    );
  }
  return (
    <ul className="space-y-2">
      {warnings.map((w, i) => {
        const meta = SEVERITY_META[w.severity];
        return (
          <li
            key={`${w.code}-${i}`}
            className={`flex gap-3 rounded-lg border ${meta.border} ${meta.bg} px-3 py-2.5`}
          >
            <span
              className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white ${meta.dot}`}
              aria-hidden
            >
              {meta.icon}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-sm font-semibold ${meta.text}`}>
                  {w.title}
                </span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wide ${meta.text} ${meta.bg} border ${meta.border}`}
                >
                  {meta.label}
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-600">{w.message}</p>
              {w.affected_components && w.affected_components.length > 0 && (
                <p className="mt-1 text-xs text-slate-400">
                  Affected: {w.affected_components.join(", ")}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function Stat({
  label,
  value,
  accent = "text-slate-900",
}: {
  label: string;
  value: string;
  accent?: string;
}): React.JSX.Element {
  return (
    <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
      <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </div>
      <div className={`mt-1 text-2xl font-semibold tabular-nums ${accent}`}>
        {value}
      </div>
    </div>
  );
}

function CompareBar({
  value,
  max,
  fillClass,
  label,
}: {
  value: number;
  max: number;
  fillClass: string;
  label: string;
}): React.JSX.Element {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-slate-500">
        <span>{label}</span>
        <span className="tabular-nums">{fmt(value)}</span>
      </div>
      <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${fillClass}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function SectionTitle({
  children,
}: {
  children: React.ReactNode;
}): React.JSX.Element {
  return (
    <h3 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
      {children}
    </h3>
  );
}

/* -------------------------------- panels --------------------------------- */

function SpecsPanel({ project }: { project: Project }): React.JSX.Element {
  const components = project.components ?? [];
  const headers = [
    "Name",
    "Qty",
    "Dimensions (mm)",
    "Power typ/max (W)",
    "Input V",
    "Op. temp (°C)",
    "Mounting",
  ];
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200">
      <div className="max-h-[28rem] overflow-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-slate-50">
            <tr>
              {headers.map((h) => (
                <th
                  key={h}
                  className="border-b border-slate-200 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {components.length === 0 && (
              <tr>
                <td
                  colSpan={headers.length}
                  className="px-4 py-6 text-center text-slate-400"
                >
                  No components.
                </td>
              </tr>
            )}
            {components.map((c: Component, i) => {
              const cat = CATEGORY_META[c.category] ?? CATEGORY_META.other;
              const dims = c.dimensions_mm;
              const dimStr = dims
                ? `${fmt(dims.width)}×${fmt(dims.height)}×${fmt(dims.depth)}`
                : DASH;
              const power =
                c.typical_power_w === undefined && c.max_power_w === undefined
                  ? DASH
                  : `${fmt(c.typical_power_w)} / ${fmt(c.max_power_w)}`;
              const inputV = c.input_voltage
                ? `${fmt(
                    c.input_voltage.nominal_v ?? c.input_voltage.min_v,
                  )} (${c.input_voltage.type})`
                : DASH;
              const temp = c.operating_temp_c
                ? `${fmt(c.operating_temp_c.min)}…${fmt(c.operating_temp_c.max)}`
                : DASH;
              return (
                <tr
                  key={c.id}
                  className={`${
                    i % 2 === 1 ? "bg-slate-50/60" : "bg-white"
                  } transition-colors hover:bg-indigo-50/50`}
                >
                  <td className="border-b border-slate-100 px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <span aria-hidden>{cat.icon}</span>
                      <span className="font-medium text-slate-800">
                        {c.name}
                      </span>
                    </div>
                  </td>
                  <td className="border-b border-slate-100 px-4 py-2.5 tabular-nums text-slate-600">
                    {fmt(c.quantity)}
                  </td>
                  <td className="border-b border-slate-100 px-4 py-2.5 tabular-nums text-slate-600">
                    {dimStr}
                  </td>
                  <td className="border-b border-slate-100 px-4 py-2.5 tabular-nums text-slate-600">
                    {power}
                  </td>
                  <td className="border-b border-slate-100 px-4 py-2.5 text-slate-600">
                    {inputV}
                  </td>
                  <td className="border-b border-slate-100 px-4 py-2.5 tabular-nums text-slate-600">
                    {temp}
                  </td>
                  <td className="border-b border-slate-100 px-4 py-2.5 text-slate-600">
                    {c.mounting ?? DASH}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function PowerPanel({ result }: { result: AnalysisResult }): React.JSX.Element {
  const power = result.power;
  const max = Math.max(power.total_typical_w, power.total_max_w, 1);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat
          label="Typical draw"
          value={fmt(power.total_typical_w, " W")}
          accent="text-indigo-600"
        />
        <Stat label="Max draw" value={fmt(power.total_max_w, " W")} />
      </div>
      <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <CompareBar
          value={power.total_typical_w}
          max={max}
          fillClass="bg-indigo-500"
          label="Typical"
        />
        <CompareBar
          value={power.total_max_w}
          max={max}
          fillClass="bg-slate-400"
          label="Max"
        />
      </div>
      <div className="space-y-2">
        <SectionTitle>Warnings</SectionTitle>
        <WarningList warnings={power.warnings} />
      </div>
    </div>
  );
}

function PoePanel({ result }: { result: AnalysisResult }): React.JSX.Element {
  const poe = result.poe;
  const overBudget = poe.required_poe_w > poe.available_poe_w;
  const overPorts = poe.port_count_required > poe.port_count_available;
  const budgetPct =
    poe.available_poe_w > 0
      ? Math.min(100, (poe.required_poe_w / poe.available_poe_w) * 100)
      : poe.required_poe_w > 0
        ? 100
        : 0;
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-slate-200 bg-white p-4">
        <div className="mb-2 flex items-end justify-between">
          <SectionTitle>PoE Power Budget</SectionTitle>
          <span
            className={`text-sm font-semibold tabular-nums ${
              overBudget ? "text-red-600" : "text-emerald-600"
            }`}
          >
            {fmt(poe.required_poe_w, " W")} / {fmt(poe.available_poe_w, " W")}
          </span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className={`h-full rounded-full ${
              overBudget ? "bg-red-500" : "bg-emerald-500"
            }`}
            style={{ width: `${budgetPct}%` }}
          />
        </div>
        {overBudget && (
          <p className="mt-2 text-xs font-medium text-red-600">
            Required PoE power exceeds available budget.
          </p>
        )}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat
          label="Ports required"
          value={fmt(poe.port_count_required)}
          accent={overPorts ? "text-red-600" : "text-slate-900"}
        />
        <Stat label="Ports available" value={fmt(poe.port_count_available)} />
      </div>
      {overPorts && (
        <p className="-mt-2 text-xs font-medium text-red-600">
          Required port count exceeds available ports.
        </p>
      )}
      <div className="space-y-2">
        <SectionTitle>Warnings</SectionTitle>
        <WarningList warnings={poe.warnings} />
      </div>
    </div>
  );
}

function BatteryPanel({
  result,
}: {
  result: AnalysisResult;
}): React.JSX.Element {
  const battery = result.battery;
  const desired = battery.desired_runtime_hours;
  const underTypical =
    desired !== undefined && battery.estimated_runtime_hours_typical < desired;
  const underMax =
    desired !== undefined && battery.estimated_runtime_hours_max < desired;
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Capacity" value={fmt(battery.capacity_wh, " Wh")} />
        <Stat
          label="Runtime (typical)"
          value={fmt(battery.estimated_runtime_hours_typical, " h")}
          accent={underTypical ? "text-red-600" : "text-slate-900"}
        />
        <Stat
          label="Runtime (max load)"
          value={fmt(battery.estimated_runtime_hours_max, " h")}
          accent={underMax ? "text-red-600" : "text-slate-900"}
        />
        <Stat
          label="Desired runtime"
          value={fmt(desired, " h")}
          accent="text-indigo-600"
        />
      </div>
      {underTypical && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          Estimated runtime falls short of the desired backup runtime.
        </div>
      )}
      <div className="space-y-2">
        <SectionTitle>Warnings</SectionTitle>
        <WarningList warnings={battery.warnings} />
      </div>
    </div>
  );
}

function ThermalPanel({
  result,
}: {
  result: AnalysisResult;
}): React.JSX.Element {
  const thermal = result.thermal;
  const env = result.environment;
  const riskMeta: Record<
    AnalysisResult["thermal"]["risk"],
    { label: string; cls: string }
  > = {
    low: { label: "Low", cls: "bg-emerald-50 text-emerald-700 border-emerald-200" },
    medium: { label: "Medium", cls: "bg-amber-50 text-amber-700 border-amber-200" },
    high: { label: "High", cls: "bg-red-50 text-red-700 border-red-200" },
  };
  const risk = riskMeta[thermal.risk] ?? riskMeta.medium;

  const floorMismatch =
    env.min_component_temp_c > env.project_min_temp_c; // component can't go as cold as environment
  const ceilMismatch =
    env.max_component_temp_c < env.project_max_temp_c; // component can't take environment heat

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Stat
          label="Estimated heat load"
          value={fmt(thermal.estimated_heat_load_w, " W")}
        />
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
          <div className="text-xs font-medium uppercase tracking-wide text-slate-400">
            Thermal risk
          </div>
          <span
            className={`mt-1 inline-block rounded-full border px-3 py-1 text-sm font-semibold ${risk.cls}`}
          >
            {risk.label}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <SectionTitle>Thermal Warnings</SectionTitle>
        <WarningList warnings={thermal.warnings} />
      </div>

      <div className="space-y-3 rounded-lg border border-slate-200 bg-white p-4">
        <SectionTitle>Environment temperature envelope</SectionTitle>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div
            className={`rounded-lg border px-3 py-2 ${
              floorMismatch
                ? "border-red-200 bg-red-50"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="text-xs uppercase tracking-wide text-slate-400">
              Cold side
            </div>
            <div className="mt-1 text-sm text-slate-700">
              Environment min:{" "}
              <span className="font-semibold tabular-nums">
                {fmt(env.project_min_temp_c, "°C")}
              </span>
            </div>
            <div className="text-sm text-slate-700">
              Component floor:{" "}
              <span className="font-semibold tabular-nums">
                {fmt(env.min_component_temp_c, "°C")}
              </span>
            </div>
            {floorMismatch && (
              <p className="mt-1 text-xs font-medium text-red-600">
                Components rated warmer than the coldest expected environment.
              </p>
            )}
          </div>
          <div
            className={`rounded-lg border px-3 py-2 ${
              ceilMismatch
                ? "border-red-200 bg-red-50"
                : "border-slate-200 bg-slate-50"
            }`}
          >
            <div className="text-xs uppercase tracking-wide text-slate-400">
              Hot side
            </div>
            <div className="mt-1 text-sm text-slate-700">
              Environment max:{" "}
              <span className="font-semibold tabular-nums">
                {fmt(env.project_max_temp_c, "°C")}
              </span>
            </div>
            <div className="text-sm text-slate-700">
              Component ceiling:{" "}
              <span className="font-semibold tabular-nums">
                {fmt(env.max_component_temp_c, "°C")}
              </span>
            </div>
            {ceilMismatch && (
              <p className="mt-1 text-xs font-medium text-red-600">
                Components rated cooler than the hottest expected environment.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <SectionTitle>Environment Warnings</SectionTitle>
        <WarningList warnings={env.warnings} />
      </div>
    </div>
  );
}

function WiringPanel({
  result,
}: {
  result: AnalysisResult;
}): React.JSX.Element {
  const recs = result.wiring?.recommendations ?? [];
  const missing = result.wiring?.missing_items ?? [];
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
      <div className="space-y-2">
        <SectionTitle>Recommendations</SectionTitle>
        {recs.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
            No recommendations.
          </div>
        ) : (
          <ul className="space-y-2">
            {recs.map((r, i) => (
              <li
                key={i}
                className="flex gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-slate-700"
              >
                <span className="mt-0.5 text-emerald-600" aria-hidden>
                  ✓
                </span>
                <span>{r}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="space-y-2">
        <SectionTitle>Missing / To Confirm</SectionTitle>
        {missing.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
            Nothing outstanding.
          </div>
        ) : (
          <ul className="space-y-2">
            {missing.map((m, i) => (
              <li
                key={i}
                className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-slate-700"
              >
                <span className="mt-0.5 text-amber-600" aria-hidden>
                  ▲
                </span>
                <span>{m}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function ReportList({
  title,
  items,
}: {
  title: string;
  items: string[];
}): React.JSX.Element | null {
  if (!items || items.length === 0) return null;
  return (
    <section className="space-y-2">
      <SectionTitle>{title}</SectionTitle>
      <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700 marker:text-indigo-400">
        {items.map((it, i) => (
          <li key={i}>{it}</li>
        ))}
      </ul>
    </section>
  );
}

function ReportParagraph({
  title,
  text,
}: {
  title: string;
  text?: string;
}): React.JSX.Element | null {
  if (!text) return null;
  return (
    <section className="space-y-2">
      <SectionTitle>{title}</SectionTitle>
      <p className="text-sm leading-relaxed text-slate-700">{text}</p>
    </section>
  );
}

function ReportPanel({
  result,
  markdownExport,
}: {
  result: AnalysisResult;
  markdownExport?: string;
}): React.JSX.Element {
  const report = result.report;
  if (!report) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        No design-review report is available for this analysis yet.
      </div>
    );
  }

  function downloadMarkdown() {
    if (!markdownExport) {
      window.print();
      return;
    }
    const blob = new Blob([markdownExport], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "boxbrain-design-review.md";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-slate-800">
          Design Review Report
        </h2>
        <button
          type="button"
          onClick={downloadMarkdown}
          className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-600 transition-colors hover:border-indigo-300 hover:text-indigo-600"
        >
          {markdownExport ? "Download Markdown" : "Print"}
        </button>
      </div>

      <ReportParagraph
        title="Executive Summary"
        text={report.executive_summary}
      />
      <ReportList title="Top Risks" items={report.top_risks} />
      <ReportParagraph
        title="Compatibility Analysis"
        text={report.compatibility_analysis}
      />
      <ReportList
        title="Wiring Recommendations"
        items={report.wiring_recommendations}
      />
      <ReportList
        title="Layout Recommendations"
        items={report.layout_recommendations}
      />
      <ReportList
        title="Missing Information"
        items={report.missing_information}
      />

      {report.final_verdict && (
        <section className="space-y-2">
          <SectionTitle>Final Verdict</SectionTitle>
          <div className="rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-3 text-sm font-medium leading-relaxed text-indigo-900">
            {report.final_verdict}
          </div>
        </section>
      )}
    </div>
  );
}

/* --------------------------------- root ---------------------------------- */

export default function DetailTabs({
  result,
  project,
  markdownExport,
}: {
  result: AnalysisResult;
  project: Project;
  markdownExport?: string;
}): React.JSX.Element {
  const [active, setActive] = React.useState<TabKey>("specs");

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="border-b border-slate-200 px-2">
        <nav className="flex flex-wrap gap-1" role="tablist">
          {TABS.map((t) => {
            const isActive = t.key === active;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActive(t.key)}
                className={`-mb-px border-b-2 px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-slate-500 hover:text-slate-800"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-5">
        {active === "specs" && <SpecsPanel project={project} />}
        {active === "power" && <PowerPanel result={result} />}
        {active === "poe" && <PoePanel result={result} />}
        {active === "battery" && <BatteryPanel result={result} />}
        {active === "thermal" && <ThermalPanel result={result} />}
        {active === "wiring" && <WiringPanel result={result} />}
        {active === "report" && (
          <ReportPanel result={result} markdownExport={markdownExport} />
        )}
      </div>
    </div>
  );
}
