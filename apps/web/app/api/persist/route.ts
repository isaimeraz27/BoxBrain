import type { AnalysisResult, Project } from "@boxbrain/core";
import { isSupabaseConfigured } from "../../../../../src/db/config";
import { saveAnalysisSnapshot } from "../../../../../src/db/analysis-snapshots";
import { saveAIReport } from "../../../../../src/db/ai-reports";
import {
  createProject,
  getProjectById,
  updateProject,
} from "../../../../../src/db/projects";
import type { AIReport } from "../../../../../src/types/ai-report";

type PersistBody = {
  project: Project;
  analysis: AnalysisResult;
  report?: unknown;
  markdown_export?: string;
  source?: "anthropic" | "fallback";
  project_id?: string;
  component_links?: { url: string; quantity: number }[];
};

function parseBody(body: unknown): PersistBody | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (!b.project || typeof b.project !== "object") return null;
  if (!b.analysis || typeof b.analysis !== "object") return null;
  return b as PersistBody;
}

export async function POST(req: Request) {
  if (!isSupabaseConfigured()) {
    return Response.json(
      {
        error: "supabase_not_configured",
        message: "Supabase env vars are not set on this deployment.",
      },
      { status: 503 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "invalid_json" }, { status: 400 });
  }

  const payload = parseBody(body);
  if (!payload) {
    return Response.json(
      { error: "validation_failed", message: "Expected project and analysis." },
      { status: 400 },
    );
  }

  try {
    const { project, analysis, component_links } = payload;
    let projectId = payload.project_id;

    if (projectId) {
      const existing = await getProjectById(projectId);
      if (existing) {
        await updateProject(projectId, {
          name: project.name,
          payload: project,
          component_links: component_links ?? null,
        });
      } else {
        const row = await createProject({ project, component_links });
        projectId = row.id;
      }
    } else {
      const row = await createProject({ project, component_links });
      projectId = row.id;
    }

    const snapshot = await saveAnalysisSnapshot(projectId!, analysis);

    let ai_report_id: string | undefined;
    if (payload.report && payload.source) {
      const saved = await saveAIReport({
        projectId: projectId!,
        report: payload.report as AIReport,
        source: payload.source,
        analysisSnapshotId: snapshot.id,
        markdownExport: payload.markdown_export,
      });
      ai_report_id = saved.id;
    }

    return Response.json({
      project_id: projectId,
      analysis_snapshot_id: snapshot.id,
      ai_report_id,
    });
  } catch (err) {
    return Response.json(
      {
        error: "persist_failed",
        message: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
