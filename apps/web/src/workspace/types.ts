// Shared state contract for the BoxBrain workspace (onboarding + Claude-style
// project workspace). All workspace components import from here.

import type { Project, AnalysisResult } from "../types";

export type BuildMode = "links" | "concept";

export type ChatRole = "user" | "assistant";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
};

// idle  -> brief not submitted yet (chat shows the form)
// rendering -> analyze request in flight (viewport animates)
// ready -> analysis returned; real dashboard rendered
// error -> analyze request failed; message in `error`
export type RenderStatus = "idle" | "rendering" | "ready" | "error";

export type WorkspaceProject = {
  id: string;
  name: string;
  mode: BuildMode;
  createdAt: number;
  status: RenderStatus;
  messages: ChatMessage[];
  // Populated after a successful POST /api/analyze.
  project?: Project;
  result?: AnalysisResult;
  markdownExport?: string;
  reportSource?: "anthropic" | "fallback";
  supabaseProjectId?: string;
  error?: string;
};

export const MODE_META: Record<
  BuildMode,
  { label: string; short: string; icon: string; tagline: string; blurb: string }
> = {
  links: {
    label: "I have my parts",
    short: "Parts ready",
    icon: "🔗",
    tagline: "Paste links. Catch design problems early.",
    blurb:
      "You've already picked your components. Drop in the product links and BoxBrain extracts the specs, checks fit, power, PoE, thermal, and wires up a concept layout.",
  },
  concept: {
    label: "Help me design it",
    short: "Need a design",
    icon: "✨",
    tagline: "Describe it. We'll source compatible parts.",
    blurb:
      "Not sure what to buy yet? Describe the build in plain language and BoxBrain proposes the most compatible off-the-shelf components and renders a concept.",
  },
};
