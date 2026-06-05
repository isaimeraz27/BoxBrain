import { useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { DISCLAIMER } from "../ui";

type Status = "idle" | "searching" | "pending_backend";

type Environment = "" | "indoor" | "outdoor" | "vehicle" | "industrial";

const ENVIRONMENT_OPTIONS: { value: Exclude<Environment, "">; label: string }[] =
  [
    { value: "indoor", label: "Indoor" },
    { value: "outdoor", label: "Outdoor" },
    { value: "vehicle", label: "Vehicle" },
    { value: "industrial", label: "Industrial" },
  ];

export default function ConceptBuilder() {
  const [description, setDescription] = useState<string>("");
  const [environment, setEnvironment] = useState<Environment>("");
  const [budget, setBudget] = useState<string>("");
  const [sizeLimit, setSizeLimit] = useState<string>("");
  const [backupHours, setBackupHours] = useState<string>("");
  const [featureDraft, setFeatureDraft] = useState<string>("");
  const [features, setFeatures] = useState<string[]>([]);
  const [status, setStatus] = useState<Status>("idle");

  const descriptionEmpty = description.trim().length === 0;

  function addFeature() {
    const value = featureDraft.trim();
    if (value.length === 0) return;
    setFeatures((prev) =>
      prev.includes(value) ? prev : [...prev, value]
    );
    setFeatureDraft("");
  }

  function handleFeatureKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      addFeature();
    }
  }

  function removeFeature(value: string) {
    setFeatures((prev) => prev.filter((f) => f !== value));
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (descriptionEmpty) return;
    setStatus("searching");
    window.setTimeout(() => {
      setStatus("pending_backend");
    }, 1400);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[55fr_45fr]">
        {/* LEFT — inputs */}
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-semibold text-slate-900">
            Help me design it
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Describe what you want to build. BoxBrain will suggest the most
            compatible off-the-shelf parts and sketch a concept layout.
          </p>

          <div className="mt-6 space-y-5">
            {/* Main description */}
            <div>
              <label
                htmlFor="cb-description"
                className="block text-sm font-medium text-slate-600"
              >
                What do you want to build?
              </label>
              <textarea
                id="cb-description"
                rows={6}
                value={description}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  setDescription(e.target.value)
                }
                placeholder="e.g. An outdoor license-plate-recognition camera station with edge AI compute, cellular backhaul, PoE cameras, and at least 4 hours of battery backup. Mounted on a pole, must survive -10°C winters."
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            {/* Optional constraints */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="cb-environment"
                  className="block text-sm font-medium text-slate-600"
                >
                  Environment{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <select
                  id="cb-environment"
                  value={environment}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                    setEnvironment(e.target.value as Environment)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="">Select…</option>
                  {ENVIRONMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="cb-budget"
                  className="block text-sm font-medium text-slate-600"
                >
                  Rough budget{" "}
                  <span className="font-normal text-slate-400">(USD)</span>
                </label>
                <input
                  id="cb-budget"
                  type="number"
                  min={0}
                  value={budget}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setBudget(e.target.value)
                  }
                  placeholder="e.g. 2500"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="cb-size"
                  className="block text-sm font-medium text-slate-600"
                >
                  Size limit{" "}
                  <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="cb-size"
                  type="text"
                  value={sizeLimit}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setSizeLimit(e.target.value)
                  }
                  placeholder="e.g. fits a 400×300×200mm enclosure"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label
                  htmlFor="cb-backup"
                  className="block text-sm font-medium text-slate-600"
                >
                  Backup runtime{" "}
                  <span className="font-normal text-slate-400">(hours)</span>
                </label>
                <input
                  id="cb-backup"
                  type="number"
                  min={0}
                  value={backupHours}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    setBackupHours(e.target.value)
                  }
                  placeholder="e.g. 4"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            {/* Must-have features tag input */}
            <div>
              <label
                htmlFor="cb-feature"
                className="block text-sm font-medium text-slate-600"
              >
                Must-have features{" "}
                <span className="font-normal text-slate-400">
                  (press Enter to add)
                </span>
              </label>
              <input
                id="cb-feature"
                type="text"
                value={featureDraft}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setFeatureDraft(e.target.value)
                }
                onKeyDown={handleFeatureKeyDown}
                placeholder="e.g. PoE, cellular failover, IP66"
                className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              {features.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2">
                  {features.map((feature) => (
                    <li key={feature}>
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs text-indigo-700">
                        {feature}
                        <button
                          type="button"
                          onClick={() => removeFeature(feature)}
                          aria-label={`Remove ${feature}`}
                          className="rounded-full text-indigo-400 transition-colors hover:text-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                          ×
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Primary action */}
            <button
              type="submit"
              disabled={descriptionEmpty || status === "searching"}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              {status === "searching" ? "Searching…" : "Find Compatible Parts"}
            </button>
          </div>
        </form>

        {/* RIGHT — result / render placeholder */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">
            Concept preview
          </h2>
          <div className="mt-4">
            {status === "idle" && <IdleState />}
            {status === "searching" && <SearchingState />}
            {status === "pending_backend" && <PendingState />}
          </div>
          <p className="mt-6 border-t border-slate-100 pt-4 text-xs leading-relaxed text-slate-400">
            {DISCLAIMER}
          </p>
        </div>
      </div>
    </div>
  );
}

function IdleState() {
  return (
    <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center">
      <span className="text-4xl" aria-hidden="true">
        📦
      </span>
      <p className="mt-4 max-w-xs text-sm text-slate-500">
        Describe your build and BoxBrain will propose a compatible parts list
        and concept render here.
      </p>
    </div>
  );
}

function SearchingState() {
  return (
    <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
      <span
        className="h-8 w-8 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600"
        aria-hidden="true"
      />
      <p className="mt-4 max-w-xs text-sm font-medium text-slate-600">
        Searching for compatible components and checking fit, power, and
        thermal…
      </p>
    </div>
  );
}

function PendingState() {
  return (
    <div className="flex min-h-[18rem] flex-col items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50 p-8 text-center">
      <span className="text-3xl" aria-hidden="true">
        🛠️
      </span>
      <p className="mt-4 max-w-sm text-sm font-medium text-indigo-900">
        Suggested parts list and concept render will appear here.
      </p>
      <p className="mt-2 max-w-sm text-xs text-indigo-700">
        AI component sourcing is being wired up and isn't connected yet.
      </p>
    </div>
  );
}
