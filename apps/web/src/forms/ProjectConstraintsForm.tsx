import {
  LOCATION_TYPES,
  SUN_EXPOSURES,
  HUMIDITY_LEVELS,
  MOUNTINGS,
} from "./formTypes";
import type { ProjectConstraintsDraft } from "./formTypes";

function toNum(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isNaN(n) ? undefined : n;
}

const inputClass =
  "w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none";
const labelClass = "block text-xs font-medium text-slate-400 mb-1";

function SectionHeader({ children }: { children: string }) {
  return (
    <div className="border-b border-white/10 pb-2">
      <h3 className="text-xs uppercase tracking-wide text-slate-500 font-semibold">
        {children}
      </h3>
    </div>
  );
}

function NumberField({
  label,
  value,
  suffix,
  placeholder,
  onChange,
}: {
  label: string;
  value: number | undefined;
  suffix: string;
  placeholder?: string;
  onChange: (next: number | undefined) => void;
}) {
  return (
    <div>
      <label className={labelClass}>{label}</label>
      <div className="relative">
        <input
          type="number"
          inputMode="decimal"
          className={`${inputClass} pr-12`}
          placeholder={placeholder}
          value={value === undefined ? "" : value}
          onChange={(e) => onChange(toNum(e.target.value))}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-slate-500">
          {suffix}
        </span>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none">
      <input
        type="checkbox"
        className="h-4 w-4 rounded border-white/20 bg-white/5 text-indigo-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none accent-indigo-500"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="text-sm text-slate-300">{label}</span>
    </label>
  );
}

export default function ProjectConstraintsForm({
  value,
  onChange,
  onSubmit,
  submitLabel = "Continue",
}: {
  value: ProjectConstraintsDraft;
  onChange: (next: ProjectConstraintsDraft) => void;
  onSubmit: () => void;
  submitLabel?: string;
}) {
  const setEnclosure = (
    patch: Partial<ProjectConstraintsDraft["enclosure"]>,
  ) => {
    onChange({ ...value, enclosure: { ...value.enclosure, ...patch } });
  };
  const setEnvironment = (
    patch: Partial<ProjectConstraintsDraft["environment"]>,
  ) => {
    onChange({ ...value, environment: { ...value.environment, ...patch } });
  };
  const setRequirements = (
    patch: Partial<ProjectConstraintsDraft["requirements"]>,
  ) => {
    onChange({ ...value, requirements: { ...value.requirements, ...patch } });
  };

  const mounting = value.requirements.preferred_mounting ?? [];
  const toggleMounting = (m: string) => {
    const next = mounting.includes(m)
      ? mounting.filter((x) => x !== m)
      : [...mounting, m];
    setRequirements({ preferred_mounting: next });
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit();
      }}
      className="rounded-xl border border-white/10 bg-white/[0.02] p-6 space-y-8"
    >
      {/* PROJECT */}
      <section className="space-y-4">
        <SectionHeader>Project</SectionHeader>
        <div>
          <label className={labelClass}>Name</label>
          <input
            type="text"
            className={inputClass}
            placeholder="My enclosure project"
            value={value.name}
            onChange={(e) => onChange({ ...value, name: e.target.value })}
          />
        </div>
      </section>

      {/* ENCLOSURE */}
      <section className="space-y-4">
        <SectionHeader>Enclosure</SectionHeader>
        <div className="grid grid-cols-3 gap-3">
          <NumberField
            label="Width"
            suffix="mm"
            value={value.enclosure.width_mm}
            onChange={(n) => setEnclosure({ width_mm: n })}
          />
          <NumberField
            label="Height"
            suffix="mm"
            value={value.enclosure.height_mm}
            onChange={(n) => setEnclosure({ height_mm: n })}
          />
          <NumberField
            label="Depth"
            suffix="mm"
            value={value.enclosure.depth_mm}
            onChange={(n) => setEnclosure({ depth_mm: n })}
          />
        </div>
        <div>
          <label className={labelClass}>Material</label>
          <input
            type="text"
            className={inputClass}
            placeholder="powder-coated steel"
            value={value.enclosure.material ?? ""}
            onChange={(e) =>
              setEnclosure({
                material: e.target.value === "" ? undefined : e.target.value,
              })
            }
          />
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-3 pt-1">
          <ToggleRow
            label="Sealed"
            checked={value.enclosure.sealed ?? false}
            onChange={(b) => setEnclosure({ sealed: b })}
          />
          <ToggleRow
            label="Has fan"
            checked={value.enclosure.has_fan ?? false}
            onChange={(b) => setEnclosure({ has_fan: b })}
          />
          <ToggleRow
            label="Has vents"
            checked={value.enclosure.has_vents ?? false}
            onChange={(b) => setEnclosure({ has_vents: b })}
          />
        </div>
      </section>

      {/* ENVIRONMENT */}
      <section className="space-y-4">
        <SectionHeader>Environment</SectionHeader>
        <div>
          <label className={labelClass}>Location type</label>
          <select
            className={inputClass}
            value={value.environment.location_type}
            onChange={(e) =>
              setEnvironment({
                location_type: e.target
                  .value as ProjectConstraintsDraft["environment"]["location_type"],
              })
            }
          >
            {LOCATION_TYPES.map((lt) => (
              <option key={lt} value={lt} className="bg-slate-900">
                {lt}
              </option>
            ))}
          </select>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Min temp"
            suffix="°C"
            value={value.environment.min_temp_c}
            onChange={(n) => setEnvironment({ min_temp_c: n })}
          />
          <NumberField
            label="Max temp"
            suffix="°C"
            value={value.environment.max_temp_c}
            onChange={(n) => setEnvironment({ max_temp_c: n })}
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelClass}>Sun exposure</label>
            <select
              className={inputClass}
              value={value.environment.sun_exposure ?? ""}
              onChange={(e) =>
                setEnvironment({
                  sun_exposure:
                    e.target.value === ""
                      ? undefined
                      : (e.target
                          .value as ProjectConstraintsDraft["environment"]["sun_exposure"]),
                })
              }
            >
              <option value="" className="bg-slate-900">
                —
              </option>
              {SUN_EXPOSURES.map((s) => (
                <option key={s} value={s} className="bg-slate-900">
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>Humidity</label>
            <select
              className={inputClass}
              value={value.environment.humidity ?? ""}
              onChange={(e) =>
                setEnvironment({
                  humidity:
                    e.target.value === ""
                      ? undefined
                      : (e.target
                          .value as ProjectConstraintsDraft["environment"]["humidity"]),
                })
              }
            >
              <option value="" className="bg-slate-900">
                —
              </option>
              {HUMIDITY_LEVELS.map((h) => (
                <option key={h} value={h} className="bg-slate-900">
                  {h}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* REQUIREMENTS */}
      <section className="space-y-4">
        <SectionHeader>Requirements</SectionHeader>
        <div className="grid grid-cols-2 gap-3">
          <NumberField
            label="Desired backup runtime"
            suffix="h"
            value={value.requirements.desired_backup_runtime_hours}
            onChange={(n) =>
              setRequirements({ desired_backup_runtime_hours: n })
            }
          />
          <NumberField
            label="Service clearance"
            suffix="mm"
            value={value.requirements.service_clearance_mm}
            onChange={(n) => setRequirements({ service_clearance_mm: n })}
          />
        </div>
        <div>
          <label className={labelClass}>Preferred mounting</label>
          <div className="flex flex-wrap gap-2">
            {MOUNTINGS.map((m) => {
              const selected = mounting.includes(m);
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => toggleMounting(m)}
                  className={
                    "rounded-full px-3 py-1 text-xs transition-colors " +
                    (selected
                      ? "bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/40"
                      : "bg-white/5 text-slate-400 hover:text-slate-200")
                  }
                  aria-pressed={selected}
                >
                  {m}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <div className="pt-2">
        <button
          type="submit"
          className="w-full rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-400 hover:to-violet-400 focus:ring-2 focus:ring-indigo-400 focus:outline-none transition-colors"
        >
          {submitLabel}
        </button>
      </div>
    </form>
  );
}
