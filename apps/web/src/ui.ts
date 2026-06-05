import type { Severity, ComponentCategory } from "./types";

// Shared visual language. Every dashboard component imports from here so
// green/yellow/red stays consistent across cards, score, and warnings.

export type StatusKey = "good" | "caution" | "high_risk" | "not_recommended";

export const STATUS_META: Record<
  StatusKey,
  { label: string; text: string; bg: string; ring: string; dot: string }
> = {
  good: {
    label: "Good",
    text: "text-emerald-700",
    bg: "bg-emerald-50",
    ring: "ring-emerald-200",
    dot: "bg-emerald-500",
  },
  caution: {
    label: "Caution",
    text: "text-amber-700",
    bg: "bg-amber-50",
    ring: "ring-amber-200",
    dot: "bg-amber-500",
  },
  high_risk: {
    label: "High Risk",
    text: "text-orange-700",
    bg: "bg-orange-50",
    ring: "ring-orange-200",
    dot: "bg-orange-500",
  },
  not_recommended: {
    label: "Not Recommended",
    text: "text-red-700",
    bg: "bg-red-50",
    ring: "ring-red-200",
    dot: "bg-red-500",
  },
};

export const SEVERITY_META: Record<
  Severity,
  { label: string; text: string; bg: string; border: string; dot: string; icon: string }
> = {
  info: {
    label: "Info",
    text: "text-sky-700",
    bg: "bg-sky-50",
    border: "border-sky-200",
    dot: "bg-sky-500",
    icon: "ℹ",
  },
  warning: {
    label: "Warning",
    text: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-500",
    icon: "▲",
  },
  critical: {
    label: "Critical",
    text: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
    dot: "bg-red-500",
    icon: "✕",
  },
};

// Map a 0–100 score to a status bucket (spec thresholds).
export function scoreToStatus(score: number): StatusKey {
  if (score >= 85) return "good";
  if (score >= 65) return "caution";
  if (score >= 40) return "high_risk";
  return "not_recommended";
}

export function scoreColor(score: number): string {
  const s = scoreToStatus(score);
  return {
    good: "text-emerald-600",
    caution: "text-amber-600",
    high_risk: "text-orange-600",
    not_recommended: "text-red-600",
  }[s];
}

export const CATEGORY_META: Record<
  ComponentCategory,
  { label: string; icon: string }
> = {
  compute: { label: "Compute", icon: "🧠" },
  camera: { label: "Camera", icon: "📷" },
  router: { label: "Router", icon: "📡" },
  switch: { label: "Switch", icon: "🔀" },
  battery: { label: "Battery", icon: "🔋" },
  power_supply: { label: "Power Supply", icon: "🔌" },
  fan: { label: "Fan", icon: "🌀" },
  sensor: { label: "Sensor", icon: "📍" },
  relay: { label: "Relay", icon: "⚡" },
  enclosure: { label: "Enclosure", icon: "📦" },
  other: { label: "Other", icon: "🔧" },
};

export const DISCLAIMER =
  "BoxBrain provides preliminary design-review guidance only. Final designs should be reviewed by a qualified engineer or installer before production or deployment.";
