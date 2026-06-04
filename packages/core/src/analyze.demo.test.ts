import { describe, expect, it } from "vitest";

import { analyze } from "./analyze.js";
import { getDemoProject } from "./seed/demo-project.js";
import { WarningCodes } from "./warnings/codes.js";

describe("analyze demo LPR pedestal project", () => {
  const result = analyze(getDemoProject());
  const codes = result.all_warnings.map((w) => w.code);

  it("returns a populated analysis result", () => {
    expect(result.buildability_score).toBeGreaterThanOrEqual(0);
    expect(result.buildability_score).toBeLessThanOrEqual(100);
    expect(result.summary.headline).toBeTruthy();
    expect(result.power.total_typical_w).toBeGreaterThan(0);
    expect(result.layout.zones.length).toBeGreaterThan(0);
    expect(result.wiring.recommendations.length).toBeGreaterThan(0);
  });

  it("warns battery runtime is below 4-hour target", () => {
    expect(codes).toContain(WarningCodes.BATTERY_RUNTIME_BELOW_TARGET);
    expect(result.battery.desired_runtime_hours).toBe(4);
    expect(result.battery.estimated_runtime_hours_typical).toBeLessThan(4);
  });

  it("warns battery cold risk at -10°C ambient", () => {
    expect(codes).toContain(WarningCodes.BATTERY_TEMP_COLD);
  });

  it("warns thermal risk for sealed outdoor enclosure", () => {
    expect(codes).toContain(WarningCodes.THERMAL_HIGH_SEALED);
  });

  it("warns voltage / backup conversion gap (12V battery vs 48V loads)", () => {
    const voltageCodes = codes.filter(
      (c) =>
        c === WarningCodes.VOLTAGE_RAIL_MISMATCH ||
        c === WarningCodes.MISSING_VOLTAGE_CONVERSION,
    );
    expect(voltageCodes.length).toBeGreaterThan(0);
  });

  it("does not exceed PoE budget for two 25W cameras on 60W switch", () => {
    expect(result.poe.required_poe_w).toBe(50);
    expect(result.poe.available_poe_w).toBe(60);
    expect(codes).not.toContain(WarningCodes.POE_BUDGET_EXCEEDED);
  });

  it("does not flag PSU undersized when output_power_w covers downstream load", () => {
    expect(codes).not.toContain(WarningCodes.POWER_SUPPLY_UNDERSIZED);
  });

  it("scores demo as high risk (prototypeable), not flat zero", () => {
    expect(result.summary.status).toBe("high_risk");
    expect(result.buildability_score).toBeGreaterThanOrEqual(40);
    expect(result.buildability_score).toBeLessThan(65);
    expect(result.summary.headline).toMatch(/prototypeable/i);
  });
});
