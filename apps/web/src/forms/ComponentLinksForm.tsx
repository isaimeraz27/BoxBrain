import { useEffect, useState } from "react";
import { emptyLink } from "./formTypes";
import type { ComponentLinkDraft } from "./formTypes";

let idCounter = 0;
function nextId(): string {
  idCounter += 1;
  return `link-${Date.now()}-${idCounter}`;
}

function toQty(s: string): number {
  const n = Math.floor(Number(s));
  if (!Number.isFinite(n) || n < 1) return 1;
  return n;
}

export default function ComponentLinksForm({
  value,
  onChange,
  onSubmit,
  busy,
  busyLabel = "Extracting…",
}: {
  value: ComponentLinkDraft[];
  onChange: (next: ComponentLinkDraft[]) => void;
  onSubmit: () => void;
  busy?: boolean;
  busyLabel?: string;
}) {
  const [openSpecs, setOpenSpecs] = useState<Record<string, boolean>>({});

  // Seed 3 blank rows on first mount when starting empty.
  useEffect(() => {
    if (value.length === 0) {
      onChange([nextId(), nextId(), nextId()].map((id) => emptyLink(id)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function updateRow(id: string, patch: Partial<ComponentLinkDraft>): void {
    onChange(value.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function addRow(): void {
    onChange([...value, emptyLink(nextId())]);
  }

  function removeRow(id: string): void {
    if (value.length <= 1) return;
    onChange(value.filter((row) => row.id !== id));
    setOpenSpecs((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }

  function toggleSpecs(id: string): void {
    setOpenSpecs((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  const canSubmit =
    !busy && value.some((row) => row.url.trim().length > 0);

  return (
    <div className="space-y-5">
      <header className="space-y-1">
        <h2 className="text-lg font-semibold text-slate-100">Your parts</h2>
        <p className="text-sm text-slate-400">
          Paste a link per component. BoxBrain extracts the specs — you can edit
          them before analysis.
        </p>
      </header>

      <div className="space-y-3">
        {value.map((row) => {
          const specsOpen = Boolean(openSpecs[row.id]);
          return (
            <div
              key={row.id}
              className="rounded-lg bg-white/[0.03] border border-white/10 p-3 space-y-3"
            >
              <div className="flex items-start gap-3">
                <div className="flex-1 space-y-1">
                  <label className="block text-xs text-slate-400">
                    Product link
                  </label>
                  <input
                    type="url"
                    value={row.url}
                    onChange={(e) => updateRow(row.id, { url: e.target.value })}
                    placeholder="https://manufacturer.com/product…"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="w-20 space-y-1">
                  <label className="block text-xs text-slate-400">Qty</label>
                  <input
                    type="number"
                    min={1}
                    value={row.quantity}
                    onChange={(e) =>
                      updateRow(row.id, { quantity: toQty(e.target.value) })
                    }
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div className="pt-6">
                  <button
                    type="button"
                    onClick={() => removeRow(row.id)}
                    disabled={value.length <= 1}
                    aria-label="Remove product"
                    title="Remove product"
                    className="h-9 w-9 flex items-center justify-center rounded-lg text-slate-500 hover:text-red-400 hover:bg-white/5 disabled:opacity-30 disabled:hover:text-slate-500 disabled:hover:bg-transparent disabled:cursor-not-allowed transition-colors"
                  >
                    ×
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={() => toggleSpecs(row.id)}
                  className="text-xs text-slate-400 hover:text-slate-200 transition-colors"
                >
                  {specsOpen ? "− hide specs" : "+ paste specs"}
                </button>
                {specsOpen && (
                  <textarea
                    value={row.pastedSpecs ?? ""}
                    onChange={(e) =>
                      updateRow(row.id, { pastedSpecs: e.target.value })
                    }
                    rows={4}
                    placeholder="Optional: paste the product's spec sheet text if the link can't be fetched"
                    className="w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-y"
                  />
                )}
              </div>
            </div>
          );
        })}
      </div>

      <button
        type="button"
        onClick={addRow}
        className="text-sm text-indigo-400 hover:text-indigo-300 transition-colors"
      >
        + Add another product
      </button>

      <footer className="pt-2">
        <button
          type="button"
          onClick={onSubmit}
          disabled={!canSubmit}
          className="inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 font-medium text-white bg-gradient-to-r from-indigo-500 to-violet-500 hover:from-indigo-400 hover:to-violet-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {busy ? (
            <>
              <span
                className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin"
                aria-hidden="true"
              />
              {busyLabel}
            </>
          ) : (
            "Extract specs"
          )}
        </button>
      </footer>
    </div>
  );
}
