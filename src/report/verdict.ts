import type { BuildabilityStatus } from "../types/analysis.js";

export type { BuildabilityStatus };

/** Map buildability score (0–100) to verdict status per spec bands. */
export function scoreToVerdict(score: number): BuildabilityStatus {
  const clamped = Math.max(0, Math.min(100, score));
  if (clamped >= 85) return "good";
  if (clamped >= 65) return "caution";
  if (clamped >= 40) return "high_risk";
  return "not_recommended";
}

export function statusLabel(status: BuildabilityStatus): string {
  switch (status) {
    case "good":
      return "Good";
    case "caution":
      return "Caution";
    case "high_risk":
      return "High risk";
    case "not_recommended":
      return "Not recommended";
  }
}

export function statusHeadlinePrefix(status: BuildabilityStatus): string {
  switch (status) {
    case "good":
      return "Preliminary verdict: Likely buildable";
    case "caution":
      return "Preliminary verdict: Buildable with reservations";
    case "high_risk":
      return "Preliminary verdict: High risk but may be prototypeable with changes";
    case "not_recommended":
      return "Preliminary verdict: Not recommended without major redesign";
  }
}

export function isActionRequired(status: BuildabilityStatus): boolean {
  return status === "high_risk" || status === "not_recommended";
}
