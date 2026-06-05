import assert from "node:assert/strict";
import { analyze, getDemoProject, WARNING_CODES } from "@boxbrain/core";
import { generateFallbackReport } from "../fallback-report.js";
import { exportDesignPacket } from "../markdown-export.js";
import { scoreToVerdict } from "../verdict.js";

const demoProject = getDemoProject();
const demoAnalysis = analyze(demoProject);

assert.equal(scoreToVerdict(90), "good");
assert.equal(scoreToVerdict(85), "good");
assert.equal(scoreToVerdict(84), "caution");
assert.equal(scoreToVerdict(65), "caution");
assert.equal(scoreToVerdict(64), "high_risk");
assert.equal(scoreToVerdict(40), "high_risk");
assert.equal(scoreToVerdict(39), "not_recommended");

const report = generateFallbackReport(demoProject, demoAnalysis);
const codes = demoAnalysis.all_warnings.map((w) => w.code);

assert.equal(report.verdict.status, scoreToVerdict(demoAnalysis.buildability_score));
assert.ok(
  report.executive_summary.includes("Outdoor LPR Pedestal"),
  "executive summary references project name",
);
assert.ok(
  report.sections.battery.summary.includes(String(demoAnalysis.battery.estimated_runtime_hours_typical)) ||
    report.sections.battery.key_findings.some((f) =>
      f.includes(String(demoAnalysis.battery.estimated_runtime_hours_typical)),
    ),
  "battery section uses analysis runtime from @boxbrain/core",
);
assert.ok(
  report.sections.poe.calculated_facts?.some((f) => f.includes("50")) &&
    report.sections.poe.calculated_facts?.some((f) => f.includes("60")),
  "PoE section cites required/available watts from core analysis",
);

assert.ok(codes.includes(WARNING_CODES.BATTERY_RUNTIME_BELOW_TARGET));
assert.ok(codes.includes(WARNING_CODES.BATTERY_TEMP_COLD));
assert.ok(codes.includes(WARNING_CODES.THERMAL_HIGH_SEALED));

const criticalCodes = new Set(
  demoAnalysis.all_warnings
    .filter((w) => w.severity === "critical")
    .map((w) => w.code),
);
for (const code of criticalCodes) {
  assert.ok(
    report.top_risks.some((r) => r.warning_codes.includes(code)),
    `top_risks includes critical code ${code}`,
  );
}

assert.ok(report.wiring_recommendations.length > 0);
assert.ok(report.layout_recommendations.length > 0);
assert.equal(report.verdict.headline, demoAnalysis.summary.headline);

const markdown = exportDesignPacket(demoProject, demoAnalysis, report);
assert.ok(markdown.includes("# BoxBrain Design Review Packet"));

console.log("fallback-report.test.ts: all assertions passed");
console.log("Demo headline:", report.verdict.headline);
console.log("Core score:", demoAnalysis.buildability_score, demoAnalysis.summary.status);
