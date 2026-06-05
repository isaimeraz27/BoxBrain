import { analyze, getBackupDemoProject } from "@boxbrain/core";

export async function GET() {
  const project = getBackupDemoProject();
  const result = analyze(project);
  return Response.json({
    project,
    result,
    analysis: result,
    meta: { fixture: "backup-lpr-pedestal", for: "ci_and_fallback_only" },
  });
}
