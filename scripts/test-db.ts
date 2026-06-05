import { getBackupDemoProject } from "@boxbrain/core";
import { isSupabaseConfigured } from "../src/db/config.js";
import { getSupabaseAdmin } from "../src/db/client.js";
import { runAndPersistProjectWorkflow } from "../src/db/workflow.js";

async function main() {
  if (!isSupabaseConfigured()) {
    console.error(
      "Supabase not configured. Add to .env:\n  SUPABASE_URL=https://xxx.supabase.co\n  SUPABASE_SERVICE_ROLE_KEY=sk_...  (secret key from Supabase dashboard)",
    );
    process.exit(1);
  }

  const client = getSupabaseAdmin()!;
  const { error: pingError } = await client.from("projects").select("id").limit(1);
  if (pingError) {
    console.error("Supabase connection failed:", pingError.message);
    console.error(
      "\nHave you run the migration? Paste supabase/migrations/001_initial_schema.sql into the Supabase SQL Editor.",
    );
    process.exit(1);
  }

  console.log("Supabase connected.");

  const demo = getBackupDemoProject();
  console.log("Running full workflow for backup demo project:", demo.name);

  const result = await runAndPersistProjectWorkflow({ project: demo });
  console.log("Saved project_id:", result.project_id);
  console.log("Analysis snapshot:", result.analysis_snapshot_id);
  console.log("AI report:", result.ai_report_id, `(${result.report_source})`);
  console.log("Score:", result.analysis.buildability_score, result.analysis.summary.status);
  console.log("Markdown length:", result.markdown_export.length, "chars");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
