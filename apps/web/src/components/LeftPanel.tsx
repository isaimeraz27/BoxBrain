import type { Project, Component } from "../types";
import { CATEGORY_META, DISCLAIMER } from "../ui";

type Props = {
  project: Project;
  analyzed: boolean;
  onAnalyze: () => void;
};

/** A single label/value row in a compact definition-list style. */
function SpecRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1">
      <dt className="shrink-0 text-xs font-medium uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="text-right text-sm font-medium text-slate-700">{children}</dd>
    </div>
  );
}

/** A small pill badge used for boolean enclosure traits. */
function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md bg-indigo-50 px-1.5 py-0.5 text-[11px] font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
      {children}
    </span>
  );
}

/** A subtle outlined chip used for component spec highlights. */
function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
      {children}
    </span>
  );
}

/** A capitalized, sentence-cased label from a snake/lowercase enum value. */
function humanize(value: string): string {
  return value
    .split("_")
    .map((w) => (w.length ? w[0].toUpperCase() + w.slice(1) : w))
    .join(" ");
}

/** Pick 1–2 meaningful spec chips for a component row. */
function componentChips(c: Component): string[] {
  const chips: string[] = [];

  if (typeof c.typical_power_w === "number") {
    chips.push(`${c.typical_power_w} W`);
  } else if (typeof c.max_power_w === "number") {
    chips.push(`${c.max_power_w} W max`);
  }

  if (c.input_voltage) {
    const v = c.input_voltage;
    const volts =
      typeof v.nominal_v === "number" ? `${v.nominal_v}V` : `${v.min_v}–${v.max_v}V`;
    chips.push(`${volts} ${v.type}`);
  }

  if (typeof c.battery_capacity_wh === "number") {
    chips.push(`${c.battery_capacity_wh} Wh`);
  }

  if (chips.length === 0 && typeof c.port_count === "number") {
    chips.push(`${c.port_count} ports`);
  }

  return chips.slice(0, 2);
}

export default function LeftPanel({ project, analyzed, onAnalyze }: Props) {
  const { enclosure, environment, requirements, components } = project;

  const enclosureBadges: string[] = [];
  if (enclosure.sealed) enclosureBadges.push("Sealed");
  if (enclosure.has_fan) enclosureBadges.push("Fan");
  if (enclosure.has_vents) enclosureBadges.push("Vents");

  return (
    <aside className="flex h-full w-[360px] shrink-0 flex-col overflow-y-auto border-r border-slate-200 bg-white">
      {/* Wordmark / logo */}
      <div className="border-b border-slate-200 px-5 py-5">
        <div className="flex items-center gap-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-base font-bold text-white">
            B
          </span>
          <span className="text-lg font-semibold tracking-tight text-slate-900">
            BoxBrain
          </span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500">
          Know if your hardware build works before opening CAD.
        </p>
      </div>

      <div className="flex flex-1 flex-col gap-5 px-5 py-5">
        {/* Project Constraints */}
        <section>
          <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Project Constraints
          </h2>

          <div className="rounded-lg border border-slate-200 p-3">
            <div className="mb-2 truncate text-sm font-semibold text-slate-900">
              {project.name}
            </div>

            <dl className="divide-y divide-slate-100">
              <SpecRow label="Enclosure">
                {enclosure.width_mm} × {enclosure.height_mm} × {enclosure.depth_mm} mm
              </SpecRow>
              {enclosure.material ? (
                <SpecRow label="Material">{humanize(enclosure.material)}</SpecRow>
              ) : null}
              {enclosureBadges.length > 0 ? (
                <SpecRow label="Traits">
                  <span className="flex flex-wrap justify-end gap-1">
                    {enclosureBadges.map((b) => (
                      <Badge key={b}>{b}</Badge>
                    ))}
                  </span>
                </SpecRow>
              ) : null}

              <SpecRow label="Location">{humanize(environment.location_type)}</SpecRow>
              <SpecRow label="Temp">
                {environment.min_temp_c}°C to {environment.max_temp_c}°C
              </SpecRow>
              {environment.sun_exposure ? (
                <SpecRow label="Sun">{humanize(environment.sun_exposure)}</SpecRow>
              ) : null}
              {environment.humidity ? (
                <SpecRow label="Humidity">{humanize(environment.humidity)}</SpecRow>
              ) : null}

              {typeof requirements.desired_backup_runtime_hours === "number" ? (
                <SpecRow label="Backup">
                  {requirements.desired_backup_runtime_hours} h
                </SpecRow>
              ) : null}
              {typeof requirements.service_clearance_mm === "number" ? (
                <SpecRow label="Clearance">
                  {requirements.service_clearance_mm} mm
                </SpecRow>
              ) : null}
              {requirements.preferred_mounting && requirements.preferred_mounting.length > 0 ? (
                <SpecRow label="Mounting">
                  {requirements.preferred_mounting.map(humanize).join(", ")}
                </SpecRow>
              ) : null}
            </dl>
          </div>
        </section>

        {/* Components */}
        <section>
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Components
            </h2>
            <span className="text-[11px] font-medium text-slate-400">
              {components.length}
            </span>
          </div>

          <ul className="flex flex-col gap-1.5">
            {components.map((c) => {
              const meta = CATEGORY_META[c.category];
              const chips = componentChips(c);
              return (
                <li
                  key={c.id}
                  className="flex items-center gap-3 rounded-lg border border-slate-200 px-3 py-2"
                >
                  <span className="text-lg leading-none" aria-hidden="true">
                    {meta.icon}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium text-slate-800">
                        {c.name}
                      </span>
                      {c.quantity > 1 ? (
                        <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-500">
                          ×{c.quantity}
                        </span>
                      ) : null}
                    </div>
                    {chips.length > 0 ? (
                      <div className="mt-1 flex flex-wrap gap-1">
                        {chips.map((chip) => (
                          <Chip key={chip}>{chip}</Chip>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Analyze action */}
      <div className="sticky bottom-0 border-t border-slate-200 bg-white px-5 py-4">
        <button
          type="button"
          onClick={onAnalyze}
          className={
            analyzed
              ? "w-full rounded-lg border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition-colors hover:bg-indigo-100"
              : "w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700"
          }
        >
          {analyzed ? "Re-analyze" : "Analyze"}
        </button>
        <p className="mt-3 text-[10px] leading-relaxed text-slate-400">{DISCLAIMER}</p>
      </div>
    </aside>
  );
}
