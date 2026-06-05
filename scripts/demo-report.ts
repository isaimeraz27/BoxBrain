#!/usr/bin/env npx tsx
/**
 * Demo: @boxbrain/core analyze → Claude Opus report (or fallback without API key).
 *
 * Usage:
 *   cp .env.example .env   # add ANTHROPIC_API_KEY
 *   npm run demo:report
 */
import { getDemoProject } from "@boxbrain/core";
import { analyzeProject } from "../src/api/analyze-handler.js";
import { generateReport } from "../src/api/report-handler.js";
import { isAnthropicConfigured } from "../src/ai/config.js";
import { exportDesignPacket } from "../src/report/markdown-export.js";

async function main() {
  console.log(
    isAnthropicConfigured()
      ? "Anthropic configured — calling Claude Opus for report"
      : "ANTHROPIC_API_KEY not set — using fallback template report",
  );

  const project = getDemoProject();
  const analysis = analyzeProject(project);
  const { report, source } = await generateReport(project, analysis);

  console.log("\n--- Report source:", source);
  console.log("Buildability score:", analysis.buildability_score);
  console.log("Verdict:", report.verdict.status, "—", report.verdict.headline);
  console.log("Top risks:", report.top_risks.length);
  console.log("Warning codes:", analysis.all_warnings.map((w) => w.code).join(", "));
  console.log("\nExecutive summary:\n", report.executive_summary);

  const markdown = exportDesignPacket(project, analysis, report);
  console.log("\nMarkdown packet length:", markdown.length, "chars");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
