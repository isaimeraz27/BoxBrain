import React from "react";
import { DISCLAIMER } from "../ui";

type Status = "idle" | "analyzing" | "pending_backend";

type Environment = "" | "indoor" | "outdoor" | "vehicle" | "industrial";

type ProductLink = {
  id: number;
  url: string;
};

const ENVIRONMENT_OPTIONS: { value: Exclude<Environment, "">; label: string }[] = [
  { value: "indoor", label: "Indoor" },
  { value: "outdoor", label: "Outdoor" },
  { value: "vehicle", label: "Vehicle" },
  { value: "industrial", label: "Industrial" },
];

const inputClasses =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500";

const labelClasses = "block text-sm font-medium text-slate-600";

export default function LinkAnalyzer() {
  const [projectName, setProjectName] = React.useState("");
  const [width, setWidth] = React.useState("");
  const [height, setHeight] = React.useState("");
  const [depth, setDepth] = React.useState("");
  const [environment, setEnvironment] = React.useState<Environment>("");
  const [minTemp, setMinTemp] = React.useState("");
  const [maxTemp, setMaxTemp] = React.useState("");
  const [backupHours, setBackupHours] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [links, setLinks] = React.useState<ProductLink[]>([
    { id: 0, url: "" },
    { id: 1, url: "" },
    { id: 2, url: "" },
  ]);
  const [status, setStatus] = React.useState<Status>("idle");

  const nextId = React.useRef(3);
  const timerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  React.useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  function updateLink(id: number, url: string) {
    setLinks((prev) => prev.map((link) => (link.id === id ? { ...link, url } : link)));
  }

  function addLink() {
    setLinks((prev) => [...prev, { id: nextId.current++, url: "" }]);
  }

  function removeLink(id: number) {
    setLinks((prev) => (prev.length <= 1 ? prev : prev.filter((link) => link.id !== id)));
  }

  function handleAnalyze() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("analyzing");
    timerRef.current = setTimeout(() => {
      setStatus("pending_backend");
    }, 1200);
  }

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <div className="flex flex-col gap-6 lg:flex-row">
          {/* LEFT — INPUTS */}
          <section className="w-full lg:w-[55%]">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h1 className="text-xl font-semibold text-slate-900">I have my parts</h1>
              <p className="mt-1 text-sm text-slate-500">
                Paste links to the products you&apos;ve chosen. BoxBrain will pull the specs and
                wire up a concept layout.
              </p>

              {/* Enclosure & environment constraints */}
              <div className="mt-6 space-y-5">
                <div>
                  <label htmlFor="projectName" className={labelClasses}>
                    Project name
                  </label>
                  <input
                    id="projectName"
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="e.g. Rooftop camera node"
                    className={`mt-1.5 ${inputClasses}`}
                  />
                </div>

                <div>
                  <span className={labelClasses}>Enclosure dimensions (mm)</span>
                  <div className="mt-1.5 grid grid-cols-3 gap-3">
                    <input
                      type="number"
                      value={width}
                      onChange={(e) => setWidth(e.target.value)}
                      placeholder="Width"
                      className={inputClasses}
                    />
                    <input
                      type="number"
                      value={height}
                      onChange={(e) => setHeight(e.target.value)}
                      placeholder="Height"
                      className={inputClasses}
                    />
                    <input
                      type="number"
                      value={depth}
                      onChange={(e) => setDepth(e.target.value)}
                      placeholder="Depth"
                      className={inputClasses}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="environment" className={labelClasses}>
                    Environment
                  </label>
                  <select
                    id="environment"
                    value={environment}
                    onChange={(e) => setEnvironment(e.target.value as Environment)}
                    className={`mt-1.5 ${inputClasses} ${
                      environment === "" ? "text-slate-400" : ""
                    }`}
                  >
                    <option value="" disabled>
                      Select an environment…
                    </option>
                    {ENVIRONMENT_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="minTemp" className={labelClasses}>
                      Min ambient °C
                    </label>
                    <input
                      id="minTemp"
                      type="number"
                      value={minTemp}
                      onChange={(e) => setMinTemp(e.target.value)}
                      placeholder="e.g. -10"
                      className={`mt-1.5 ${inputClasses}`}
                    />
                  </div>
                  <div>
                    <label htmlFor="maxTemp" className={labelClasses}>
                      Max ambient °C
                    </label>
                    <input
                      id="maxTemp"
                      type="number"
                      value={maxTemp}
                      onChange={(e) => setMaxTemp(e.target.value)}
                      placeholder="e.g. 45"
                      className={`mt-1.5 ${inputClasses}`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="backupHours" className={labelClasses}>
                    Desired backup runtime (hours)
                  </label>
                  <input
                    id="backupHours"
                    type="number"
                    value={backupHours}
                    onChange={(e) => setBackupHours(e.target.value)}
                    placeholder="e.g. 4"
                    className={`mt-1.5 ${inputClasses}`}
                  />
                </div>

                <div>
                  <label htmlFor="notes" className={labelClasses}>
                    Notes
                  </label>
                  <textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any constraints, mounting preferences, or context…"
                    rows={3}
                    className={`mt-1.5 ${inputClasses} resize-y`}
                  />
                </div>
              </div>

              {/* Product link rows */}
              <div className="mt-7 border-t border-slate-200 pt-6">
                <span className={labelClasses}>Product links</span>
                <p className="mt-0.5 text-xs text-slate-400">One URL per component.</p>
                <div className="mt-3 space-y-3">
                  {links.map((link) => (
                    <div key={link.id} className="flex items-center gap-2">
                      <input
                        type="url"
                        value={link.url}
                        onChange={(e) => updateLink(link.id, e.target.value)}
                        placeholder="https://manufacturer.com/product..."
                        className={inputClasses}
                      />
                      <button
                        type="button"
                        onClick={() => removeLink(link.id)}
                        disabled={links.length <= 1}
                        aria-label="Remove product link"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-300 text-slate-400 transition hover:border-slate-400 hover:text-slate-600 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <span aria-hidden="true" className="text-lg leading-none">
                          ×
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={addLink}
                  className="mt-3 text-sm font-medium text-indigo-600 transition hover:text-indigo-700"
                >
                  + Add another product
                </button>
              </div>

              <button
                type="button"
                onClick={handleAnalyze}
                disabled={status === "analyzing"}
                className="mt-7 w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {status === "analyzing" ? "Analyzing…" : "Analyze Products"}
              </button>
            </div>
          </section>

          {/* RIGHT — RESULT / RENDER PLACEHOLDER */}
          <section className="w-full lg:w-[45%]">
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm lg:sticky lg:top-8">
              <h2 className="text-sm font-medium text-slate-600">Result</h2>

              <div className="mt-4">
                {status === "analyzing" && (
                  <div className="flex flex-col items-center justify-center rounded-xl bg-slate-50 px-6 py-16 text-center">
                    <svg
                      className="h-8 w-8 animate-spin text-indigo-600"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                    >
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                      />
                    </svg>
                    <p className="mt-4 text-sm font-medium text-slate-700">
                      Reading product pages and extracting specs…
                    </p>
                    <p className="mt-1 text-xs text-slate-400">This usually takes a moment.</p>
                  </div>
                )}

                {status === "pending_backend" && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-6 py-12 text-center">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-indigo-100 text-lg text-indigo-600">
                      ⚙
                    </div>
                    <p className="mt-4 text-sm font-medium text-indigo-900">
                      Link analysis will appear here.
                    </p>
                    <p className="mt-1 text-sm text-indigo-700">
                      AI spec extraction is being wired up and isn&apos;t connected yet.
                    </p>
                  </div>
                )}

                {status === "idle" && (
                  <div className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 px-6 py-16 text-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-2xl text-slate-400">
                      <span aria-hidden="true">📐</span>
                    </div>
                    <p className="mt-4 text-sm font-medium text-slate-600">
                      Nothing analyzed yet
                    </p>
                    <p className="mt-1 max-w-xs text-sm text-slate-400">
                      Your extracted specs and concept layout will appear here after analysis.
                    </p>
                  </div>
                )}
              </div>

              <p className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-400">
                {DISCLAIMER}
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
