"use client";
import { useState } from "react";
import type { BuildMode, WorkspaceProject, ChatMessage } from "./workspace/types";
import { MODE_META } from "./workspace/types";
import type { Project, AnalysisResult } from "./types";
import Onboarding from "./workspace/Onboarding";
import ProjectsSidebar from "./workspace/ProjectsSidebar";
import ChatPanel from "./workspace/ChatPanel";
import RenderViewport from "./workspace/RenderViewport";
import ScoreHeader from "./components/ScoreHeader";
import LayoutDiagram from "./components/LayoutDiagram";
import DetailTabs from "./components/DetailTabs";
import { DISCLAIMER } from "./ui";

type Screen = "onboarding" | "workspace";

let idCounter = 0;
function uid(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

function defaultName(mode: BuildMode, existing: number): string {
  const base = mode === "links" ? "Parts build" : "Concept build";
  return existing === 0 ? base : `${base} ${existing + 1}`;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("onboarding");
  const [projects, setProjects] = useState<WorkspaceProject[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const activeProject = projects.find((p) => p.id === activeId) ?? null;

  function patchProject(id: string, patch: Partial<WorkspaceProject>) {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...patch } : p))
    );
  }

  function appendMessages(id: string, ...msgs: ChatMessage[]) {
    setProjects((prev) =>
      prev.map((p) =>
        p.id === id ? { ...p, messages: [...p.messages, ...msgs] } : p
      )
    );
  }

  function handleChoose(mode: BuildMode) {
    const count = projects.filter((p) => p.mode === mode).length;
    const project: WorkspaceProject = {
      id: uid("proj"),
      name: defaultName(mode, count),
      mode,
      createdAt: Date.now(),
      status: "idle",
      messages: [
        {
          id: uid("msg"),
          role: "assistant",
          text: `Welcome to your ${MODE_META[mode].label.toLowerCase()} build. ${MODE_META[mode].tagline}`,
        },
      ],
    };
    setProjects((prev) => [project, ...prev]);
    setActiveId(project.id);
    setScreen("workspace");
  }

  function handleNew() {
    setScreen("onboarding");
  }

  function handleSelect(id: string) {
    setActiveId(id);
    setScreen("workspace");
  }

  // Real backend: analyze -> AI report -> optional Supabase persist.
  async function handleAnalyze(built: Project, summary: string) {
    if (!activeProject) return;
    const id = activeProject.id;
    patchProject(id, { status: "rendering", project: built, error: undefined });
    appendMessages(
      id,
      { id: uid("msg"), role: "user", text: summary },
      {
        id: uid("msg"),
        role: "assistant",
        text: "Running the deterministic rules engine (fit, power, PoE, battery, thermal)…",
      }
    );

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ project: built }),
      });
      const data = (await res.json()) as
        | { analysis: AnalysisResult; result?: AnalysisResult }
        | { error: string; details?: unknown; message?: string };

      if (!res.ok || !("analysis" in data)) {
        const msg =
          "error" in data
            ? `${data.error}${data.message ? `: ${data.message}` : ""}`
            : "Analyze failed.";
        patchProject(id, { status: "error", error: msg });
        appendMessages(id, {
          id: uid("msg"),
          role: "assistant",
          text: `Analysis failed — ${msg}. Check the spec fields and try again.`,
        });
        return;
      }

      const analysis = data.analysis;

      appendMessages(id, {
        id: uid("msg"),
        role: "assistant",
        text: "Analysis complete. Generating the AI design-review report…",
      });

      let result: AnalysisResult = analysis;
      let markdownExport: string | undefined;
      let reportSource: "anthropic" | "fallback" | undefined;
      let aiReportPayload: unknown;

      try {
        const reportRes = await fetch("/api/report", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ project: built, analysis }),
        });
        const reportData = (await reportRes.json()) as {
          report?: AnalysisResult["report"];
          ai_report?: unknown;
          markdown_export?: string;
          source?: "anthropic" | "fallback";
          error?: string;
        };

        if (reportRes.ok && reportData.report) {
          result = { ...analysis, report: reportData.report };
          markdownExport = reportData.markdown_export;
          reportSource = reportData.source;
          aiReportPayload = reportData.ai_report;
        }
      } catch {
        // Report is optional — dashboard still works with analysis-only.
      }

      patchProject(id, {
        status: "ready",
        result,
        markdownExport,
        reportSource,
      });

      const reportNote = result.report
        ? ` Report (${reportSource ?? "ready"}) is on the Report tab.`
        : "";
      appendMessages(id, {
        id: uid("msg"),
        role: "assistant",
        text: `Done. Buildability ${analysis.buildability_score}/100 — ${analysis.summary.headline}. ${analysis.all_warnings.length} finding(s); see the dashboard on the right.${reportNote}`,
      });

      // Best-effort persist when Supabase is configured on the server.
      void fetch("/api/persist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project: built,
          analysis,
          report: aiReportPayload,
          markdown_export: markdownExport,
          source: reportSource,
          project_id: activeProject.supabaseProjectId,
        }),
      })
        .then(async (persistRes) => {
          if (!persistRes.ok) return;
          const saved = (await persistRes.json()) as { project_id?: string };
          if (saved.project_id) {
            patchProject(id, { supabaseProjectId: saved.project_id });
          }
        })
        .catch(() => undefined);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Network error";
      patchProject(id, { status: "error", error: msg });
      appendMessages(id, {
        id: uid("msg"),
        role: "assistant",
        text: `Couldn't reach the analyze endpoint — ${msg}.`,
      });
    }
  }

  // Concept mode has no backend endpoint yet — collect the brief only.
  function handleSubmitBrief(summary: string) {
    if (!activeProject) return;
    const id = activeProject.id;
    appendMessages(
      id,
      { id: uid("msg"), role: "user", text: summary },
      {
        id: uid("msg"),
        role: "assistant",
        text: "Brief captured. AI component sourcing isn't in the backend contract yet, so this isn't analyzed — switch to “I have my parts” to run the live engine.",
      }
    );
  }

  function handleSendMessage(text: string) {
    if (!activeProject) return;
    const id = activeProject.id;
    appendMessages(
      id,
      { id: uid("msg"), role: "user", text },
      {
        id: uid("msg"),
        role: "assistant",
        text: "Noted. Conversational design-review answers will come from the AI report endpoint once it's connected.",
      }
    );
  }

  if (screen === "onboarding") {
    return <Onboarding onChoose={handleChoose} />;
  }

  const showDashboard =
    activeProject?.status === "ready" && activeProject.result;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-950 text-slate-100">
      <ProjectsSidebar
        projects={projects}
        activeId={activeId}
        onSelect={handleSelect}
        onNew={handleNew}
      />
      {activeProject ? (
        <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 lg:grid-cols-2">
          <div className="flex min-h-0 min-w-0 flex-col border-r border-white/10">
            <ChatPanel
              key={activeProject.id}
              project={activeProject}
              onAnalyze={handleAnalyze}
              onDraftPreview={(draft) =>
                patchProject(activeProject.id, { project: draft })
              }
              onSubmitBrief={handleSubmitBrief}
              onSendMessage={handleSendMessage}
            />
          </div>
          <div className="hidden min-h-0 min-w-0 lg:block">
            {showDashboard && activeProject.result ? (
              <ResultPanel
                result={activeProject.result}
                project={activeProject.project ?? null}
                markdownExport={activeProject.markdownExport}
              />
            ) : (
              <RenderViewport project={activeProject} />
            )}
          </div>
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center text-slate-500">
          Select a build or start a new one.
        </div>
      )}
    </div>
  );
}

function ResultPanel({
  result,
  project,
  markdownExport,
}: {
  result: AnalysisResult;
  project: Project | null;
  markdownExport?: string;
}) {
  // The dashboard renderers were built light-themed; wrap on a light surface
  // so they stay readable inside the dark workspace.
  return (
    <div className="h-full overflow-y-auto bg-slate-50 text-slate-800">
      <div className="space-y-6 p-6">
        <ScoreHeader result={result} />
        {project && <LayoutDiagram result={result} project={project} />}
        {project && (
          <DetailTabs
            result={result}
            project={project}
            markdownExport={markdownExport}
          />
        )}
        <p className="pb-4 text-center text-xs text-slate-400">{DISCLAIMER}</p>
      </div>
    </div>
  );
}
