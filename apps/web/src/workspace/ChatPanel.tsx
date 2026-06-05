import { useMemo, useState } from "react";
import type { WorkspaceProject } from "./types";
import { MODE_META } from "./types";
const markUrl = "/boxbrain-mark.svg";
import ProjectConstraintsForm from "../forms/ProjectConstraintsForm";
import ComponentLinksForm from "../forms/ComponentLinksForm";
import ComponentSpecEditor from "../forms/ComponentSpecEditor";
import type {
  ProjectConstraintsDraft,
  ComponentLinkDraft,
  ComponentDraft,
} from "../forms/formTypes";
import { emptyConstraints, emptyComponent } from "../forms/formTypes";
import { buildProject } from "../forms/buildProject";
import type { Project } from "../types";

/* ------------------------------------------------------------------ */
/* Helpers                                                            */
/* ------------------------------------------------------------------ */

let seq = 0;
const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${seq++}`;

function nameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop() ?? u.hostname;
    return last
      .replace(/[-_]+/g, " ")
      .replace(/\.[a-z]+$/i, "")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 60);
  } catch {
    return "Untitled component";
  }
}

// Stand-in for POST /api/extract until the AI endpoint is wired.
// Turns link rows into low-confidence Component drafts the user then edits.
function stubExtract(links: ComponentLinkDraft[]): ComponentDraft[] {
  return links
    .filter((l) => l.url.trim().length > 0)
    .map((l) => {
      const hasSpecs = (l.pastedSpecs ?? "").trim().length > 0;
      return {
        ...emptyComponent(nextId("cmp")),
        name: nameFromUrl(l.url),
        quantity: l.quantity || 1,
        source_url: l.url,
        notes: hasSpecs ? [l.pastedSpecs!.trim().slice(0, 400)] : undefined,
        extraction_confidence: hasSpecs ? "medium" : "low",
        extraction_fields_missing: [
          "dimensions_mm",
          "input_voltage",
          "typical_power_w",
          "operating_temp_c",
        ],
      };
    });
}

function summarize(
  constraints: ProjectConstraintsDraft,
  components: ComponentDraft[]
): string {
  const e = constraints.enclosure;
  const env = constraints.environment;
  const dims =
    e.width_mm && e.height_mm && e.depth_mm
      ? `${e.width_mm}×${e.height_mm}×${e.depth_mm}mm`
      : "enclosure TBD";
  const temp =
    env.min_temp_c != null && env.max_temp_c != null
      ? `${env.min_temp_c}…${env.max_temp_c}°C`
      : "temp TBD";
  const parts = components.map((c) => c.name || "component").join(", ");
  return `Analyze "${constraints.name || "Untitled build"}" — ${env.location_type}, ${dims}, ${temp}. ${components.length} part(s): ${parts}.`;
}

type Step = "constraints" | "links" | "specs";

/* ------------------------------------------------------------------ */
/* Chat bubbles                                                       */
/* ------------------------------------------------------------------ */

function AssistantBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-3">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/5 ring-1 ring-white/10">
        <img src={markUrl} alt="" className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm border border-white/10 bg-white/5 p-4 text-sm text-slate-200">
        {children}
      </div>
    </div>
  );
}

function UserBubble({ text }: { text: string }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[85%] rounded-2xl rounded-tr-sm border border-indigo-500/30 bg-indigo-600/20 p-3 text-sm text-slate-100">
        {text}
      </div>
    </div>
  );
}

function StepDots({ step }: { step: Step }) {
  const steps: Step[] = ["constraints", "links", "specs"];
  const labels: Record<Step, string> = {
    constraints: "Constraints",
    links: "Parts",
    specs: "Specs",
  };
  const idx = steps.indexOf(step);
  return (
    <div className="mb-3 flex items-center gap-2 text-[11px] text-slate-500">
      {steps.map((s, i) => (
        <span key={s} className="flex items-center gap-2">
          <span
            className={[
              "rounded-full px-2 py-0.5",
              i === idx
                ? "bg-indigo-500/20 text-indigo-200 ring-1 ring-indigo-400/40"
                : i < idx
                  ? "text-emerald-300"
                  : "text-slate-500",
            ].join(" ")}
          >
            {i + 1}. {labels[s]}
          </span>
          {i < steps.length - 1 && <span className="text-slate-600">→</span>}
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Main                                                               */
/* ------------------------------------------------------------------ */

export default function ChatPanel({
  project,
  onAnalyze,
  onSubmitBrief,
  onSendMessage,
}: {
  project: WorkspaceProject;
  onAnalyze: (project: Project, summary: string) => void;
  onSubmitBrief: (summary: string) => void;
  onSendMessage: (text: string) => void;
}) {
  // Wizard state (resets per project because App remounts with key={id}).
  const [step, setStep] = useState<Step>("constraints");
  const [constraints, setConstraints] = useState<ProjectConstraintsDraft>(
    emptyConstraints
  );
  const [links, setLinks] = useState<ComponentLinkDraft[]>([]);
  const [components, setComponents] = useState<ComponentDraft[]>([]);
  const [extracting, setExtracting] = useState(false);

  // Concept-mode brief
  const [brief, setBrief] = useState("");

  const [composer, setComposer] = useState("");

  const hasUserMessage = project.messages.some((m) => m.role === "user");
  const showSetup = project.status === "idle" && !hasUserMessage;

  const meta = MODE_META[project.mode];

  function handleExtract() {
    setExtracting(true);
    window.setTimeout(() => {
      setComponents(stubExtract(links));
      setExtracting(false);
      setStep("specs");
    }, 1200);
  }

  function handleAnalyze() {
    const built = buildProject(project.id, project.name, constraints, components);
    onAnalyze(built, summarize(constraints, components));
  }

  function handleConceptSubmit() {
    if (!brief.trim()) return;
    onSubmitBrief(brief.trim());
  }

  function send() {
    const t = composer.trim();
    if (!t) return;
    onSendMessage(t);
    setComposer("");
  }

  const composerDisabled = project.status === "idle";

  const messages = useMemo(() => project.messages, [project.messages]);

  return (
    <div className="flex h-full flex-col bg-slate-950">
      {/* Header */}
      <div className="flex items-center gap-2 border-b border-white/10 px-5 py-3">
        <span className="truncate text-sm font-semibold text-slate-100">
          {project.name}
        </span>
        <span className="ml-auto flex items-center gap-1 rounded-full bg-white/5 px-2.5 py-1 text-xs text-slate-300 ring-1 ring-white/10">
          <span>{meta.icon}</span>
          {meta.label}
        </span>
      </div>

      {/* Conversation */}
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-5">
        {messages.map((m) =>
          m.role === "assistant" ? (
            <AssistantBubble key={m.id}>{m.text}</AssistantBubble>
          ) : (
            <UserBubble key={m.id} text={m.text} />
          )
        )}

        {showSetup && project.mode === "links" && (
          <AssistantBubble>
            <p className="mb-3 text-slate-300">
              Let's set up your build. Fill these in and I'll extract specs and
              generate a concept.
            </p>
            <StepDots step={step} />
            {step === "constraints" && (
              <ProjectConstraintsForm
                value={constraints}
                onChange={setConstraints}
                onSubmit={() => setStep("links")}
                submitLabel="Next: add parts →"
              />
            )}
            {step === "links" && (
              <ComponentLinksForm
                value={links}
                onChange={setLinks}
                onSubmit={handleExtract}
                busy={extracting}
              />
            )}
            {step === "specs" && (
              <div>
                <p className="mb-3 text-xs text-slate-400">
                  Review and edit the extracted specs. Extraction is a preview
                  stub — confidence is low until the AI endpoint is connected,
                  so please verify each value before analyzing.
                </p>
                <ComponentSpecEditor
                  value={components}
                  onChange={setComponents}
                  onSubmit={handleAnalyze}
                  onBack={() => setStep("links")}
                />
              </div>
            )}
          </AssistantBubble>
        )}

        {showSetup && project.mode === "concept" && (
          <AssistantBubble>
            <p className="mb-3 text-slate-300">
              Describe what you want to build. I'll propose compatible parts and
              a concept render.
            </p>
            <p className="mb-3 rounded-lg border border-amber-400/20 bg-amber-400/10 px-3 py-2 text-xs text-amber-200">
              Note: the AI component-sourcing endpoint isn't in the backend
              contract yet — this brief is collected but not analyzed until it's
              added.
            </p>
            <textarea
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              rows={6}
              placeholder="e.g. An outdoor license-plate camera station with edge AI compute, cellular backhaul, PoE cameras, and at least 4 hours of battery backup. Pole-mounted, must survive -10°C winters."
              className="w-full resize-y rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500/50 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              onClick={handleConceptSubmit}
              disabled={!brief.trim()}
              className="mt-3 w-full rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-medium text-white transition hover:from-indigo-400 hover:to-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Generate concept
            </button>
          </AssistantBubble>
        )}
      </div>

      {/* Composer */}
      <div className="border-t border-white/10 p-3">
        <div className="flex items-end gap-2">
          <textarea
            value={composer}
            onChange={(e) => setComposer(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send();
              }
            }}
            rows={1}
            disabled={composerDisabled}
            placeholder={
              composerDisabled
                ? "Generate a concept first…"
                : "Ask about fit, power, PoE, or thermal…"
            }
            className="max-h-32 min-h-[42px] flex-1 resize-none rounded-lg border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:border-indigo-500/50 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50"
          />
          <button
            onClick={send}
            disabled={composerDisabled || !composer.trim()}
            className="rounded-lg bg-gradient-to-r from-indigo-500 to-violet-500 px-4 py-2.5 text-sm font-medium text-white transition hover:from-indigo-400 hover:to-violet-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
