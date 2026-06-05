import type { AnalysisResult, Severity } from "../types";
import { STATUS_META, scoreToStatus, scoreColor } from "../ui";
import WarningCard from "./WarningCard";

// Map status bucket -> SVG stroke color (kept local; ui.ts only exposes text classes).
const RING_STROKE: Record<ReturnType<typeof scoreToStatus>, string> = {
  good: "#059669", // emerald-600
  caution: "#d97706", // amber-600
  high_risk: "#ea580c", // orange-600
  not_recommended: "#dc2626", // red-600
};

const SEVERITY_ORDER: Record<Severity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
};

type StatTone = "neutral" | "warn" | "danger";

function StatTile({
  label,
  value,
  hint,
  tone = "neutral",
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: StatTone;
}) {
  const toneClasses: Record<StatTone, string> = {
    neutral: "border-slate-200 bg-white text-slate-800",
    warn: "border-amber-200 bg-amber-50 text-amber-700",
    danger: "border-red-200 bg-red-50 text-red-700",
  };

  return (
    <div className={`rounded-lg border p-3 ${toneClasses[tone]}`}>
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-1 text-base font-semibold leading-tight">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export default function ScoreHeader({ result }: { result: AnalysisResult }) {
  const score = result.buildability_score;
  const clamped = Math.max(0, Math.min(100, score));
  const status = scoreToStatus(score);
  const statusMeta = STATUS_META[result.summary.status];

  // Ring geometry.
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const dash = (clamped / 100) * circumference;

  // Defensive stat-tone logic.
  const desiredRuntime = result.battery.desired_runtime_hours;
  const runtimeTypical = result.battery.estimated_runtime_hours_typical;
  const runtimeTone: StatTone =
    desiredRuntime != null && runtimeTypical < desiredRuntime
      ? "danger"
      : "neutral";

  const thermalRisk = result.thermal.risk;
  const thermalTone: StatTone =
    thermalRisk === "high" ? "danger" : thermalRisk === "medium" ? "warn" : "neutral";

  const poeTone: StatTone =
    result.poe.required_poe_w > result.poe.available_poe_w ? "danger" : "neutral";

  const fitPct = result.physical_fit.utilization_percent;
  const fitTone: StatTone = fitPct > 100 ? "danger" : fitPct > 80 ? "warn" : "neutral";

  const sortedWarnings = [...result.all_warnings].sort(
    (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity],
  );

  return (
    <section className="space-y-6">
      {/* Hero: score ring + verdict */}
      <div className="flex flex-col gap-6 rounded-lg border border-slate-200 bg-white p-6 sm:flex-row sm:items-center">
        {/* Score ring */}
        <div className="relative flex h-36 w-36 shrink-0 items-center justify-center">
          <svg className="h-36 w-36 -rotate-90" viewBox="0 0 128 128">
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke="#e2e8f0"
              strokeWidth="10"
            />
            <circle
              cx="64"
              cy="64"
              r={radius}
              fill="none"
              stroke={RING_STROKE[status]}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={`${dash} ${circumference}`}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className={`text-4xl font-bold leading-none ${scoreColor(score)}`}>
              {Math.round(score)}
            </span>
            <span className="mt-1 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Buildability
            </span>
          </div>
        </div>

        {/* Verdict + headline */}
        <div className="min-w-0 flex-1">
          <span
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset ${statusMeta.bg} ${statusMeta.text} ${statusMeta.ring}`}
          >
            <span className={`h-2 w-2 rounded-full ${statusMeta.dot}`} />
            {statusMeta.label}
          </span>
          <p className="mt-3 text-xl font-semibold leading-snug text-slate-800">
            {result.summary.headline}
          </p>
        </div>
      </div>

      {/* At-a-glance stat strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatTile
          label="Power"
          value={`${result.power.total_typical_w} W typ`}
          hint={`${result.power.total_max_w} W max`}
        />
        <StatTile
          label="PoE"
          value={`${result.poe.required_poe_w} / ${result.poe.available_poe_w} W`}
          hint="required / available"
          tone={poeTone}
        />
        <StatTile
          label="Battery"
          value={`${runtimeTypical} h`}
          hint={
            desiredRuntime != null ? `${desiredRuntime} h target` : "no target set"
          }
          tone={runtimeTone}
        />
        <StatTile
          label="Thermal"
          value={
            thermalRisk === "high"
              ? "High"
              : thermalRisk === "medium"
                ? "Medium"
                : "Low"
          }
          hint={`${result.thermal.estimated_heat_load_w} W heat`}
          tone={thermalTone}
        />
        <StatTile
          label="Fit"
          value={`${Math.round(fitPct)}%`}
          hint="enclosure used"
          tone={fitTone}
        />
      </div>

      {/* Top warnings */}
      {sortedWarnings.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            Top Warnings
          </h2>
          <div className="space-y-2">
            {sortedWarnings.map((warning, index) => (
              <WarningCard key={`${warning.code}-${index}`} warning={warning} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
