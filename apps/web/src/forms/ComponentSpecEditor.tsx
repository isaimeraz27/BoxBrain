import { useState } from "react";
import {
  CATEGORIES,
  VOLTAGE_TYPES,
  MOUNTINGS,
  emptyComponent,
} from "./formTypes";
import type { ComponentDraft } from "./formTypes";
import type { ComponentCategory } from "../types";

type Mounting = ComponentDraft["mounting"];
type VoltageType = NonNullable<ComponentDraft["input_voltage"]>["type"];
type OutputVoltageType = NonNullable<ComponentDraft["output_voltage"]>["type"];

const OUTPUT_VOLTAGE_TYPES: OutputVoltageType[] = ["DC", "AC", "PoE", "unknown"];

function toNum(s: string): number | undefined {
  const t = s.trim();
  if (t === "") return undefined;
  const n = Number(t);
  return Number.isNaN(n) ? undefined : n;
}

function toList(s: string): string[] {
  return s
    .split(",")
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

function toLines(s: string): string[] {
  return s
    .split("\n")
    .map((x) => x.trim())
    .filter((x) => x.length > 0);
}

function numStr(n: number | undefined): string {
  return n === undefined ? "" : String(n);
}

function genId(): string {
  return `cmp_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;
}

const inputCls =
  "w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500";
const labelCls =
  "block text-[11px] uppercase tracking-wide text-slate-500 mb-1";
const subHeaderCls = "text-xs text-slate-400 font-medium";

const confidenceCls: Record<NonNullable<ComponentDraft["extraction_confidence"]>, string> = {
  high: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
  medium: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  low: "bg-red-500/15 text-red-300 border-red-500/30",
};

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className={labelCls}>{label}</label>
      {children}
    </div>
  );
}

export default function ComponentSpecEditor({
  value,
  onChange,
  onSubmit,
  onBack,
}: {
  value: ComponentDraft[];
  onChange: (next: ComponentDraft[]) => void;
  onSubmit: () => void;
  onBack?: () => void;
}) {
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  function toggle(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function patch(id: string, change: Partial<ComponentDraft>) {
    onChange(
      value.map((c) => (c.id === id ? { ...c, ...change } : c)),
    );
  }

  function addComponent() {
    const id = genId();
    onChange([...value, emptyComponent(id)]);
    setExpanded((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
  }

  function removeComponent(id: string) {
    onChange(value.filter((c) => c.id !== id));
    setExpanded((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  }

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-100">
            Review component specs
          </h2>
          <p className="text-sm text-slate-400">
            Edit each component before analysis. Fields may be left blank.
          </p>
        </div>
        <button
          type="button"
          onClick={addComponent}
          className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-500"
        >
          + Add component
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 pr-1">
        {value.length === 0 ? (
          <div className="rounded-xl border border-dashed border-white/10 bg-white/[0.03] p-8 text-center text-sm text-slate-400">
            No components yet. Click “+ Add component” to start.
          </div>
        ) : (
          value.map((c) => {
            const isOpen = expanded.has(c.id);
            const missing = c.extraction_fields_missing ?? [];
            const iv = c.input_voltage;
            const ov = c.output_voltage;
            const temp = c.operating_temp_c;
            const dims = c.dimensions_mm;
            return (
              <div
                key={c.id}
                className="rounded-xl bg-white/[0.03] border border-white/10 overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => toggle(c.id)}
                  className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-white/[0.02] focus:outline-none focus:ring-2 focus:ring-inset focus:ring-indigo-500"
                >
                  <span className="text-slate-500 text-xs w-4">
                    {isOpen ? "▾" : "▸"}
                  </span>
                  <span className="shrink-0 rounded-md bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[11px] text-indigo-300">
                    {c.category}
                  </span>
                  <span className="font-medium text-slate-100 truncate">
                    {c.name.trim() || "Untitled component"}
                  </span>
                  <span className="text-xs text-slate-400 shrink-0">
                    ×{c.quantity}
                  </span>
                  <div className="ml-auto flex items-center gap-2 shrink-0">
                    {c.extraction_confidence && (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] ${confidenceCls[c.extraction_confidence]}`}
                      >
                        {c.extraction_confidence}
                      </span>
                    )}
                    {missing.length > 0 && (
                      <span className="rounded-full bg-white/5 border border-white/10 px-2 py-0.5 text-[11px] text-slate-400">
                        {missing.length} field{missing.length === 1 ? "" : "s"}{" "}
                        missing
                      </span>
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="border-t border-white/10 px-4 py-4 space-y-5">
                    {/* Identity */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>Identity</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <Field label="Name">
                          <input
                            className={inputCls}
                            value={c.name}
                            placeholder="Component name"
                            onChange={(e) =>
                              patch(c.id, { name: e.target.value })
                            }
                          />
                        </Field>
                        <Field label="Category">
                          <select
                            className={inputCls}
                            value={c.category}
                            onChange={(e) =>
                              patch(c.id, {
                                category: e.target.value as ComponentCategory,
                              })
                            }
                          >
                            {CATEGORIES.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        </Field>
                        <Field label="Quantity">
                          <input
                            type="number"
                            min={1}
                            className={inputCls}
                            value={c.quantity}
                            onChange={(e) =>
                              patch(c.id, {
                                quantity: Math.max(1, toNum(e.target.value) ?? 1),
                              })
                            }
                          />
                        </Field>
                      </div>
                    </div>

                    {/* Dimensions */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>
                        Dimensions (mm)
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <Field label="Width">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(dims.width)}
                            onChange={(e) =>
                              patch(c.id, {
                                dimensions_mm: {
                                  ...dims,
                                  width: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Height">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(dims.height)}
                            onChange={(e) =>
                              patch(c.id, {
                                dimensions_mm: {
                                  ...dims,
                                  height: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Depth">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(dims.depth)}
                            onChange={(e) =>
                              patch(c.id, {
                                dimensions_mm: {
                                  ...dims,
                                  depth: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                      </div>
                    </div>

                    {/* Weight + Power */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>Weight & power</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <Field label="Weight (kg)">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.weight_kg)}
                            onChange={(e) =>
                              patch(c.id, { weight_kg: toNum(e.target.value) })
                            }
                          />
                        </Field>
                        <Field label="Typical power W">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.typical_power_w)}
                            onChange={(e) =>
                              patch(c.id, {
                                typical_power_w: toNum(e.target.value),
                              })
                            }
                          />
                        </Field>
                        <Field label="Max power W">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.max_power_w)}
                            onChange={(e) =>
                              patch(c.id, { max_power_w: toNum(e.target.value) })
                            }
                          />
                        </Field>
                        <Field label="Rated output W (PSU)">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.output_power_w)}
                            onChange={(e) =>
                              patch(c.id, {
                                output_power_w: toNum(e.target.value),
                              })
                            }
                          />
                        </Field>
                      </div>
                    </div>

                    {/* Input voltage */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>Input voltage</div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <Field label="Min V">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(iv?.min_v)}
                            onChange={(e) =>
                              patch(c.id, {
                                input_voltage: {
                                  type: iv?.type ?? "unknown",
                                  ...iv,
                                  min_v: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Max V">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(iv?.max_v)}
                            onChange={(e) =>
                              patch(c.id, {
                                input_voltage: {
                                  type: iv?.type ?? "unknown",
                                  ...iv,
                                  max_v: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Nominal V">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(iv?.nominal_v)}
                            onChange={(e) =>
                              patch(c.id, {
                                input_voltage: {
                                  type: iv?.type ?? "unknown",
                                  ...iv,
                                  nominal_v: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Type">
                          <select
                            className={inputCls}
                            value={iv?.type ?? "unknown"}
                            onChange={(e) =>
                              patch(c.id, {
                                input_voltage: {
                                  ...iv,
                                  type: e.target.value as VoltageType,
                                },
                              })
                            }
                          >
                            {VOLTAGE_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    </div>

                    {/* Output voltage */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>Output voltage</div>
                      <div className="grid grid-cols-2 gap-3">
                        <Field label="Nominal V">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(ov?.nominal_v)}
                            onChange={(e) =>
                              patch(c.id, {
                                output_voltage: {
                                  type: ov?.type ?? "unknown",
                                  ...ov,
                                  nominal_v: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Type">
                          <select
                            className={inputCls}
                            value={ov?.type ?? "unknown"}
                            onChange={(e) =>
                              patch(c.id, {
                                output_voltage: {
                                  ...ov,
                                  type: e.target.value as OutputVoltageType,
                                },
                              })
                            }
                          >
                            {OUTPUT_VOLTAGE_TYPES.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    </div>

                    {/* PoE */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>PoE</div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div className="flex items-center gap-2 pt-5">
                          <input
                            id={`poe-${c.id}`}
                            type="checkbox"
                            className="h-4 w-4 rounded border-white/10 bg-white/5 text-indigo-500 focus:ring-2 focus:ring-indigo-500"
                            checked={c.poe_required ?? false}
                            onChange={(e) =>
                              patch(c.id, { poe_required: e.target.checked })
                            }
                          />
                          <label
                            htmlFor={`poe-${c.id}`}
                            className="text-sm text-slate-300"
                          >
                            PoE required
                          </label>
                        </div>
                        <Field label="PoE class">
                          <input
                            className={inputCls}
                            placeholder="802.3at"
                            value={c.poe_class ?? ""}
                            onChange={(e) =>
                              patch(c.id, {
                                poe_class:
                                  e.target.value === ""
                                    ? undefined
                                    : e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="PoE power W">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.poe_power_w)}
                            onChange={(e) =>
                              patch(c.id, { poe_power_w: toNum(e.target.value) })
                            }
                          />
                        </Field>
                        <Field label="PoE budget W">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.poe_budget_w)}
                            onChange={(e) =>
                              patch(c.id, { poe_budget_w: toNum(e.target.value) })
                            }
                          />
                        </Field>
                        <Field label="Port count">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.port_count)}
                            onChange={(e) =>
                              patch(c.id, { port_count: toNum(e.target.value) })
                            }
                          />
                        </Field>
                      </div>
                    </div>

                    {/* Battery + temp + ratings + mounting */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>
                        Battery, environment & mounting
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <Field label="Battery capacity Wh">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(c.battery_capacity_wh)}
                            onChange={(e) =>
                              patch(c.id, {
                                battery_capacity_wh: toNum(e.target.value),
                              })
                            }
                          />
                        </Field>
                        <Field label="Op. temp min °C">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(temp?.min)}
                            onChange={(e) =>
                              patch(c.id, {
                                operating_temp_c: {
                                  ...temp,
                                  min: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="Op. temp max °C">
                          <input
                            type="number"
                            className={inputCls}
                            value={numStr(temp?.max)}
                            onChange={(e) =>
                              patch(c.id, {
                                operating_temp_c: {
                                  ...temp,
                                  max: toNum(e.target.value),
                                },
                              })
                            }
                          />
                        </Field>
                        <Field label="IP rating">
                          <input
                            className={inputCls}
                            placeholder="IP67"
                            value={c.ip_rating ?? ""}
                            onChange={(e) =>
                              patch(c.id, {
                                ip_rating:
                                  e.target.value === ""
                                    ? undefined
                                    : e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="NEMA rating">
                          <input
                            className={inputCls}
                            placeholder="NEMA 4X"
                            value={c.nema_rating ?? ""}
                            onChange={(e) =>
                              patch(c.id, {
                                nema_rating:
                                  e.target.value === ""
                                    ? undefined
                                    : e.target.value,
                              })
                            }
                          />
                        </Field>
                        <Field label="Mounting">
                          <select
                            className={inputCls}
                            value={c.mounting ?? "unknown"}
                            onChange={(e) =>
                              patch(c.id, {
                                mounting: e.target.value as Mounting,
                              })
                            }
                          >
                            {MOUNTINGS.map((m) => (
                              <option key={m} value={m}>
                                {m}
                              </option>
                            ))}
                          </select>
                        </Field>
                      </div>
                    </div>

                    {/* Ports / notes / source */}
                    <div>
                      <div className={`${subHeaderCls} mb-2`}>
                        Ports, notes & source
                      </div>
                      <div className="space-y-3">
                        <Field label="Ports (comma-separated)">
                          <input
                            className={inputCls}
                            placeholder="RJ45, USB-C, DC barrel"
                            value={(c.ports ?? []).join(", ")}
                            onChange={(e) => {
                              const list = toList(e.target.value);
                              patch(c.id, {
                                ports: list.length > 0 ? list : undefined,
                              });
                            }}
                          />
                        </Field>
                        <Field label="Notes (one per line)">
                          <textarea
                            className={`${inputCls} min-h-[72px] resize-y`}
                            value={(c.notes ?? []).join("\n")}
                            onChange={(e) => {
                              const lines = toLines(e.target.value);
                              patch(c.id, {
                                notes: lines.length > 0 ? lines : undefined,
                              });
                            }}
                          />
                        </Field>
                        <Field label="Source URL">
                          <input
                            className={inputCls}
                            placeholder="https://…"
                            value={c.source_url ?? ""}
                            onChange={(e) =>
                              patch(c.id, {
                                source_url:
                                  e.target.value === ""
                                    ? undefined
                                    : e.target.value,
                              })
                            }
                          />
                        </Field>
                      </div>
                    </div>

                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        onClick={() => removeComponent(c.id)}
                        className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs text-red-300 hover:bg-red-500/20 focus:outline-none focus:ring-2 focus:ring-red-500"
                      >
                        Remove component
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="flex items-center justify-between gap-3 pt-4 mt-2 border-t border-white/10">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            Back
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          onClick={onSubmit}
          disabled={value.length === 0}
          className="rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-5 py-2 text-sm font-medium text-white shadow-lg shadow-indigo-500/20 hover:from-indigo-400 hover:to-violet-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Analyze build
        </button>
      </div>
    </div>
  );
}
