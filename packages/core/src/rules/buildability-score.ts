import type {
  AnalysisResult,
  SummaryStatus,
  Warning,
} from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import {
  WARNING_CODES,
  type WarningCode,
} from "../warnings/codes.js";

export type BuildabilityScoreInput = {
  warnings: Warning[];
  utilization_percent?: number;
  required_poe_w?: number;
  available_poe_w?: number;
  desired_runtime_hours?: number;
  estimated_runtime_hours_typical?: number;
  thermal_risk?: "low" | "medium" | "high";
  missing_spec_count?: number;
};

/** One score deduction per group — avoids stacking duplicate warnings. */
const PENALTY_GROUPS: { id: string; codes: WarningCode[]; deduct: number }[] =
  [
    {
      id: "voltage",
      codes: [
        WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
        WARNING_CODES.MISSING_VOLTAGE_CONVERSION,
      ],
      deduct: 18,
    },
    {
      id: "poe",
      codes: [WARNING_CODES.POE_BUDGET_EXCEEDED, WARNING_CODES.POE_PORTS_EXCEEDED],
      deduct: 20,
    },
    {
      id: "battery_runtime",
      codes: [WARNING_CODES.BATTERY_RUNTIME_BELOW_TARGET],
      deduct: 12,
    },
    {
      id: "temperature",
      codes: [
        WARNING_CODES.ENV_COLD_RISK,
        WARNING_CODES.ENV_HEAT_RISK,
        WARNING_CODES.BATTERY_TEMP_COLD,
      ],
      deduct: 12,
    },
    {
      id: "thermal",
      codes: [WARNING_CODES.THERMAL_HIGH_SEALED, WARNING_CODES.THERMAL_MEDIUM],
      deduct: 12,
    },
    {
      id: "physical_fit",
      codes: [
        WARNING_CODES.PHYSICAL_UTILIZATION_HIGH,
        WARNING_CODES.PHYSICAL_UTILIZATION_NOT_RECOMMENDED,
      ],
      deduct: 10,
    },
    {
      id: "power_supply",
      codes: [WARNING_CODES.POWER_SUPPLY_UNDERSIZED],
      deduct: 20,
    },
    {
      id: "outdoor_sun",
      codes: [WARNING_CODES.ENV_OUTDOOR_SUN],
      deduct: 6,
    },
  ];

const GROUPED_CODES = new Set(
  PENALTY_GROUPS.flatMap((g) => g.codes),
);

const SEVERITY_DEDUCT: Record<Warning["severity"], number> = {
  critical: 20,
  warning: 8,
  info: 0,
};

function statusFromScore(score: number): SummaryStatus {
  if (score >= 85) {
    return "good";
  }
  if (score >= 65) {
    return "caution";
  }
  if (score >= 40) {
    return "high_risk";
  }
  return "not_recommended";
}

function headlineFromStatus(status: SummaryStatus, score: number): string {
  switch (status) {
    case "good":
      return `Preliminary verdict: Good (${score}/100) — major checks pass with minor follow-ups.`;
    case "caution":
      return `Preliminary verdict: Caution (${score}/100) — buildable with engineering review and listed fixes.`;
    case "high_risk":
      return `Preliminary verdict: High risk but prototypeable with changes (${score}/100) — significant compatibility gaps remain; see warnings.`;
    case "not_recommended":
      return `Preliminary verdict: Not recommended (${score}/100) — resolve critical issues before prototyping.`;
  }
}

export function computeBuildabilityScore(
  input: BuildabilityScoreInput,
): number {
  let score = 100;
  const warningCodes = new Set(input.warnings.map((w) => w.code));

  for (const group of PENALTY_GROUPS) {
    if (group.codes.some((code) => warningCodes.has(code))) {
      score -= group.deduct;
    }
  }

  const penalizedCodes = new Set<string>([...GROUPED_CODES]);
  for (const w of input.warnings) {
    if (penalizedCodes.has(w.code)) {
      continue;
    }
    penalizedCodes.add(w.code);
    score -= SEVERITY_DEDUCT[w.severity];
  }

  if (input.missing_spec_count != null && input.missing_spec_count > 0) {
    score -= 5 * input.missing_spec_count;
  }

  const util = input.utilization_percent ?? 0;
  if (
    util > 55 &&
    !warningCodes.has(WARNING_CODES.PHYSICAL_UTILIZATION_HIGH) &&
    !warningCodes.has(WARNING_CODES.PHYSICAL_UTILIZATION_NOT_RECOMMENDED)
  ) {
    score -= 10;
  }

  const poeShort =
    (input.required_poe_w ?? 0) > (input.available_poe_w ?? 0) &&
    (input.required_poe_w ?? 0) > 0;
  if (poeShort && !warningCodes.has(WARNING_CODES.POE_BUDGET_EXCEEDED)) {
    score -= 20;
  }

  return Math.max(0, Math.min(100, score));
}

export function analyzeBuildabilityScore(
  project: Project,
  input: BuildabilityScoreInput,
): {
  section: Pick<AnalysisResult, "buildability_score" | "summary">;
  warnings: Warning[];
} {
  const buildability_score = computeBuildabilityScore(input);
  const status = statusFromScore(buildability_score);
  const headline = headlineFromStatus(status, buildability_score);

  return {
    section: {
      buildability_score,
      summary: { status, headline },
    },
    warnings: [],
  };
}
