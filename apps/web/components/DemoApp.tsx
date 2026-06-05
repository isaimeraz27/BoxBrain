"use client";

import dynamic from "next/dynamic";
import { useCallback, useMemo, useState } from "react";
import type { AnalysisResult, Component, Project } from "@boxbrain/core";
import type { AIReport } from "@boxbrain/server/types/ai-report";
import {
  computeComponentPlacements,
  enclosureSizeM,
} from "@/lib/layout-3d";
import type { LinkRow } from "@/lib/types";

const Scene3D = dynamic(
  () => import("@/components/Scene3D").then((m) => m.Scene3D),
  { ssr: false, loading: () => <div className="h-[420px] animate-pulse rounded-lg bg-slate-800" /> },
);

const defaultProject = (): Project => ({
  id: "user-project",
  name: "My Hardware Build",
  enclosure: {
    width_mm: 400,
    height_mm: 500,
    depth_mm: 250,
    sealed: false,
    has_fan: false,
    has_vents: true,
  },
  environment: {
    location_type: "indoor",
    min_temp_c: 10,
    max_temp_c: 35,
    sun_exposure: "none",
    humidity: "medium",
  },
  requirements: {
    desired_backup_runtime_hours: 1,
    service_clearance_mm: 40,
  },
  components: [],
});

function newLinkRow(): LinkRow {
  return { id: crypto.randomUUID(), url: "", quantity: 1 };
}

function statusColor(status: string) {
  switch (status) {
    case "good":
      return "text-box-ok";
    case "caution":
      return "text-box-warn";
    case "high_risk":
      return "text-box-warn";
    default:
      return "text-box-danger";
  }
}

export function DemoApp() {
  const [project, setProject] = useState<Project>(defaultProject);
  const [links, setLinks] = useState<LinkRow[]>([newLinkRow(), newLinkRow()]);
  const [step, setStep] = useState<"input" | "results">("input");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [report, setReport] = useState<AIReport | null>(null);
  const [extractLog, setExtractLog] = useState<string[]>([]);

  const placements = useMemo(
    () => (project.components.length ? computeComponentPlacements(project) : []),
    [project],
  );
  const encSize = useMemo(() => enclosureSizeM(project), [project]);

  const updateLink = (id: string, patch: Partial<LinkRow>) => {
    setLinks((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  };

  const runPipeline = useCallback(async () => {
    setError(null);
    setExtractLog([]);
    const validLinks = links.filter((l) => l.url.trim().startsWith("http"));
    if (validLinks.length === 0) {
      setError("Add at least one http(s) product URL");
      return;
    }

    setBusy("Extracting specs from product pages…");
    try {
      const extractRes = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          links: validLinks.map((l) => ({ url: l.url.trim(), quantity: l.quantity })),
        }),
      });
      const extractJson = await extractRes.json();
      if (!extractRes.ok) {
        throw new Error(extractJson.error ?? "Extract failed");
      }

      const log = (extractJson.extractions as Array<{ url: string; ok: boolean; error?: string }>).map(
        (e) => (e.ok ? `✓ ${e.url}` : `✗ ${e.url}: ${e.error}`),
      );
      setExtractLog(log);

      const components = extractJson.components as Component[];
      if (components.length === 0) {
        throw new Error("No components extracted successfully");
      }

      const nextProject: Project = { ...project, components };
      setProject(nextProject);

      setBusy("Running deterministic analysis…");
      const analyzeRes = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: nextProject }),
      });
      const analyzeJson = await analyzeRes.json();
      if (!analyzeRes.ok) {
        throw new Error(analyzeJson.error ?? "Analyze failed");
      }
      const result = (analyzeJson.analysis ?? analyzeJson.result) as AnalysisResult;
      setAnalysis(result);

      setBusy("Generating design review report…");
      const reportRes = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: nextProject, analysis: result }),
      });
      const reportJson = await reportRes.json();
      if (!reportRes.ok) {
        throw new Error(reportJson.error ?? "Report failed");
      }
      setReport(reportJson.report as AIReport);
      setStep("results");
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(null);
    }
  }, [links, project]);

  return (
    <div className="mx-auto min-h-screen max-w-7xl px-4 py-8">
      <header className="mb-8 border-b border-slate-700 pb-6">
        <h1 className="text-3xl font-bold tracking-tight text-white">BoxBrain</h1>
        <p className="mt-1 text-slate-400">
          Paste product links → extract specs → analyze fit, power, thermal → 3D layout preview
        </p>
      </header>

      {error && (
        <div className="mb-4 rounded-lg border border-red-800 bg-red-950/50 px-4 py-3 text-red-200">
          {error}
        </div>
      )}

      {busy && (
        <div className="mb-4 rounded-lg border border-blue-800 bg-blue-950/40 px-4 py-3 text-blue-200">
          {busy}
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="space-y-6 rounded-xl border border-slate-700 bg-box-panel p-5">
          <h2 className="text-lg font-semibold">1. Project & links</h2>

          <label className="block text-sm text-slate-400">
            Project name
            <input
              className="mt-1 w-full rounded border border-slate-600 bg-slate-900 px-3 py-2"
              value={project.name}
              onChange={(e) => setProject((p) => ({ ...p, name: e.target.value }))}
            />
          </label>

          <div>
            <p className="mb-2 text-sm font-medium text-slate-300">Assembly enclosure size</p>
            <p className="mb-2 text-xs text-slate-500">
              The box or cabinet that will hold your components (cameras, compute, switches, etc.).
            </p>
            <div className="grid grid-cols-3 gap-2 text-sm">
            {(["width_mm", "height_mm", "depth_mm"] as const).map((k) => (
              <label key={k} className="text-slate-400">
                {k.replace("_mm", "")} (mm)
                <input
                  type="number"
                  className="mt-1 w-full rounded border border-slate-600 bg-slate-900 px-2 py-1"
                  value={project.enclosure[k]}
                  onChange={(e) =>
                    setProject((p) => ({
                      ...p,
                      enclosure: { ...p.enclosure, [k]: Number(e.target.value) },
                    }))
                  }
                />
              </label>
            ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-medium text-slate-300">Product URLs</span>
              <button
                type="button"
                className="text-xs text-box-accent hover:underline"
                onClick={() => setLinks((r) => [...r, newLinkRow()])}
              >
                + Add link
              </button>
            </div>
            <div className="space-y-2">
              {links.map((row) => (
                <div key={row.id} className="flex gap-2">
                  <input
                    className="min-w-0 flex-1 rounded border border-slate-600 bg-slate-900 px-3 py-2 text-sm"
                    placeholder="https://vendor.com/product-page"
                    value={row.url}
                    onChange={(e) => updateLink(row.id, { url: e.target.value })}
                  />
                  <input
                    type="number"
                    min={1}
                    className="w-14 rounded border border-slate-600 bg-slate-900 px-2 py-2 text-sm"
                    value={row.quantity}
                    onChange={(e) =>
                      updateLink(row.id, { quantity: Number(e.target.value) || 1 })
                    }
                  />
                  <button
                    type="button"
                    className="px-2 text-slate-500 hover:text-red-400"
                    onClick={() => setLinks((r) => r.filter((x) => x.id !== row.id))}
                    aria-label="Remove"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          {extractLog.length > 0 && (
            <pre className="max-h-32 overflow-auto rounded bg-slate-900 p-2 text-xs text-slate-400">
              {extractLog.join("\n")}
            </pre>
          )}

          <button
            type="button"
            disabled={Boolean(busy)}
            onClick={runPipeline}
            className="w-full rounded-lg bg-box-accent py-3 font-semibold text-white hover:bg-blue-600 disabled:opacity-50"
          >
            Extract & Analyze
          </button>
        </section>

        <section className="space-y-4 rounded-xl border border-slate-700 bg-box-panel p-5">
          <h2 className="text-lg font-semibold">2. Extracted components</h2>
          {project.components.length === 0 ? (
            <p className="text-sm text-slate-500">Components appear after extraction.</p>
          ) : (
            <ul className="max-h-64 space-y-2 overflow-auto text-sm">
              {project.components.map((c) => (
                <li
                  key={c.id}
                  className="flex gap-3 rounded border border-slate-700 bg-slate-900/80 p-2"
                >
                  {c.product_image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={`/api/proxy-image?url=${encodeURIComponent(c.product_image_url)}`}
                      alt=""
                      className="h-14 w-14 rounded object-contain bg-white"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="font-medium truncate">{c.name}</div>
                    <div className="text-xs text-slate-500">
                      {c.category} · {c.dimensions_mm.width}×{c.dimensions_mm.height}×
                      {c.dimensions_mm.depth} mm
                      {c.extraction_confidence && ` · ${c.extraction_confidence} confidence`}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {step === "results" && analysis && (
        <div className="mt-8 space-y-8">
          <section className="rounded-xl border border-slate-700 bg-box-panel p-5">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="text-5xl font-bold">{analysis.buildability_score}</div>
                <div className={`text-lg font-medium ${statusColor(analysis.summary.status)}`}>
                  {analysis.summary.status.replace("_", " ")}
                </div>
              </div>
              <p className="max-w-xl text-sm text-slate-400">{analysis.summary.headline}</p>
            </div>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">3D layout (textured boxes)</h2>
            <p className="mb-2 text-xs text-slate-500">
              Assembly enclosure wireframe with extracted components inside. Sizes come from product
              specs; low-confidence dimensions are flagged during extraction. Product photos mapped
              on the front face when available. Drag to orbit.
            </p>
            {placements.length > 0 && (
              <Scene3D enclosureSize={encSize} placements={placements} />
            )}
          </section>

          <section className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-slate-700 bg-box-panel p-4">
              <h3 className="font-semibold text-slate-200">Warnings</h3>
              <ul className="mt-2 max-h-72 space-y-2 overflow-auto text-sm">
                {analysis.all_warnings.map((w, i) => (
                  <li
                    key={`${w.code}-${i}`}
                    className="rounded border border-slate-700 bg-slate-900/60 p-2"
                  >
                    <span
                      className={
                        w.severity === "critical"
                          ? "text-box-danger"
                          : w.severity === "warning"
                            ? "text-box-warn"
                            : "text-slate-400"
                      }
                    >
                      [{w.severity}]
                    </span>{" "}
                    <strong>{w.title}</strong>
                    <p className="text-slate-500">{w.message}</p>
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-slate-700 bg-box-panel p-4">
              <h3 className="font-semibold text-slate-200">Budgets</h3>
              <dl className="mt-2 space-y-1 text-sm text-slate-400">
                <div>Power typical: {analysis.power.total_typical_w} W</div>
                <div>Power max: {analysis.power.total_max_w} W</div>
                <div>
                  PoE: {analysis.poe.required_poe_w} / {analysis.poe.available_poe_w} W
                </div>
                <div>
                  Battery runtime (typ):{" "}
                  {analysis.battery.estimated_runtime_hours_typical.toFixed(2)} h
                </div>
                <div>Fit utilization: {analysis.physical_fit.utilization_percent.toFixed(1)}%</div>
                <div>Thermal risk: {analysis.thermal.risk}</div>
              </dl>
            </div>
          </section>

          {report && (
            <section className="rounded-xl border border-slate-700 bg-box-panel p-5">
              <h3 className="font-semibold">AI report</h3>
              <p className="mt-2 text-sm text-slate-300">{report.executive_summary}</p>
              <ul className="mt-3 list-disc pl-5 text-sm text-slate-400">
                {report.top_risks.slice(0, 5).map((r, i) => (
                  <li key={i}>
                    <strong>{r.title}</strong>
                    {r.explanation ? ` — ${r.explanation}` : null}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
