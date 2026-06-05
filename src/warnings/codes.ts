/**
 * Re-export warning codes from @boxbrain/core — single source of truth (Person 2).
 */
export {
  WARNING_CODES,
  WarningCodes,
  type WarningCode,
} from "@boxbrain/core";

import { WARNING_CODES } from "@boxbrain/core";

/** Demo LPR pedestal warnings the rules engine surfaces (see packages/core analyze.demo.test.ts) */
export const DEMO_EXPECTED_WARNING_CODES = [
  WARNING_CODES.BATTERY_RUNTIME_BELOW_TARGET,
  WARNING_CODES.BATTERY_TEMP_COLD,
  WARNING_CODES.THERMAL_HIGH_SEALED,
  WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
  WARNING_CODES.MISSING_VOLTAGE_CONVERSION,
  WARNING_CODES.ENV_OUTDOOR_SUN,
] as const;

export type DemoExpectedWarningCode =
  (typeof DEMO_EXPECTED_WARNING_CODES)[number];
