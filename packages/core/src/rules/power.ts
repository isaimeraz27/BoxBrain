import type { Component } from "../schemas/component.js";
import type { AnalysisResult, Warning } from "../schemas/analysis.js";
import type { Project } from "../schemas/project.js";
import { WARNING_CODES } from "../warnings/codes.js";
import {
  componentsByCategory,
  sumDownstreamMaxPowerW,
  sumDownstreamTypicalPowerW,
  sumMaxPowerW,
  sumPowerSupplyOutputW,
  sumTypicalPowerW,
} from "./helpers.js";

const VOLTAGE_TOLERANCE_V = 2;

type VoltageSource = {
  componentId: string;
  name: string;
  nominal_v: number;
  type: string;
};

function getVoltageSources(project: Project): VoltageSource[] {
  const sources: VoltageSource[] = [];
  for (const c of project.components) {
    if (c.output_voltage?.nominal_v != null) {
      sources.push({
        componentId: c.id,
        name: c.name,
        nominal_v: c.output_voltage.nominal_v,
        type: c.output_voltage.type,
      });
    }
  }
  return sources;
}

function inputMatchesSource(
  input: NonNullable<Component["input_voltage"]>,
  source: VoltageSource,
): boolean {
  if (input.type === "PoE" || input.type === "AC") {
    return false;
  }
  const nominal = input.nominal_v ?? (input.min_v + input.max_v) / 2;
  return (
    nominal >= source.nominal_v - VOLTAGE_TOLERANCE_V &&
    nominal <= source.nominal_v + VOLTAGE_TOLERANCE_V
  );
}

function rangeOverlapsSource(
  input: NonNullable<Component["input_voltage"]>,
  source: VoltageSource,
): boolean {
  const srcMin = source.nominal_v - VOLTAGE_TOLERANCE_V;
  const srcMax = source.nominal_v + VOLTAGE_TOLERANCE_V;
  return input.max_v >= srcMin && input.min_v <= srcMax;
}

export function analyzePower(project: Project): {
  section: Partial<AnalysisResult["power"]>;
  warnings: Warning[];
} {
  const warnings: Warning[] = [];
  const loads = project.components.filter(
    (c) =>
      c.category !== "battery" &&
      c.category !== "power_supply" &&
      c.category !== "enclosure",
  );

  const missingPower = loads.filter(
    (c) => c.typical_power_w == null && c.max_power_w == null,
  );
  for (const c of missingPower) {
    warnings.push({
      code: WARNING_CODES.MISSING_POWER_SPEC,
      severity: "warning",
      title: "Missing power specification",
      message: `${c.name} has no typical or max power (W). Power budget and battery runtime may be inaccurate.`,
      affected_components: [c.id],
    });
  }

  const total_typical_w = sumTypicalPowerW(project.components);
  const total_max_w = sumMaxPowerW(project.components);

  const supplies = componentsByCategory(project, "power_supply");
  const available_output_w = sumPowerSupplyOutputW(project.components);
  const downstream_typical_w = sumDownstreamTypicalPowerW(project.components);
  const downstream_max_w = sumDownstreamMaxPowerW(project.components);

  if (supplies.length > 0) {
    const missingOutputRating = supplies.filter((s) => s.output_power_w == null);
    for (const s of missingOutputRating) {
      warnings.push({
        code: WARNING_CODES.MISSING_SPEC,
        severity: "warning",
        title: "Power supply output rating missing",
        message: `${s.name} has no output_power_w (rated DC output). Cannot verify supply sizing against load.`,
        affected_components: [s.id],
      });
    }

    if (available_output_w > 0 && downstream_max_w > available_output_w) {
      warnings.push({
        code: WARNING_CODES.POWER_SUPPLY_UNDERSIZED,
        severity: "critical",
        title: "Power supply output undersized",
        message: `Downstream max load is ~${Math.round(downstream_max_w)} W but rated PSU output is ${available_output_w} W. Add capacity or reduce load.`,
        affected_components: supplies.map((s) => s.id),
      });
    } else if (
      available_output_w > 0 &&
      downstream_typical_w > available_output_w
    ) {
      warnings.push({
        code: WARNING_CODES.POWER_SUPPLY_UNDERSIZED,
        severity: "warning",
        title: "Typical load exceeds PSU output rating",
        message: `Downstream typical load is ~${Math.round(downstream_typical_w)} W but rated PSU output is ${available_output_w} W. Verify headroom at peak draw.`,
        affected_components: supplies.map((s) => s.id),
      });
    }
  }

  const sources = getVoltageSources(project);
  const consumers = project.components.filter(
    (c) =>
      c.input_voltage &&
      c.input_voltage.type !== "PoE" &&
      !c.poe_required &&
      c.category !== "power_supply" &&
      c.category !== "enclosure",
  );

  const unmatched: Component[] = [];
  for (const c of consumers) {
    const input = c.input_voltage!;
    if (input.type === "AC") {
      continue;
    }
    const hasMatch = sources.some(
      (src) =>
        inputMatchesSource(input, src) || rangeOverlapsSource(input, src),
    );
    if (!hasMatch && sources.length > 0) {
      unmatched.push(c);
    }
  }

  const batteries = componentsByCategory(project, "battery");
  const switches = componentsByCategory(project, "switch");
  const battery12 = batteries.find((b) => b.output_voltage?.nominal_v === 12);
  const switch48 = switches.find(
    (s) =>
      s.input_voltage?.type === "DC" &&
      (s.input_voltage.nominal_v === 48 ||
        (s.input_voltage.min_v >= 44 && s.input_voltage.max_v <= 57)),
  );

  if (battery12 && switch48) {
    warnings.push({
      code: WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
      severity: "critical",
      title: "12 V battery vs 48 V PoE switch",
      message: `Backup battery (${battery12.name}, 12 V) does not directly power the PoE switch (${switch48.name}, ~48 V DC input). Add a verified DC-DC boost, inverter/UPS architecture, or a battery system matched to the switch input voltage.`,
      affected_components: [battery12.id, switch48.id],
    });
    warnings.push({
      code: WARNING_CODES.MISSING_VOLTAGE_CONVERSION,
      severity: "critical",
      title: "Power architecture needs conversion",
      message:
        "Multiple DC voltage rails are required (e.g. 12 V for compute/router and 48 V for PoE switch). Document AC input, 48 V rail, 12 V rail, and any DC-DC converters in the power architecture.",
      affected_components: [battery12.id, switch48.id],
    });
  } else if (unmatched.length > 0) {
    for (const c of unmatched) {
      const nom = c.input_voltage!.nominal_v ?? c.input_voltage!.min_v;
      warnings.push({
        code: WARNING_CODES.VOLTAGE_RAIL_MISMATCH,
        severity: "critical",
        title: "Voltage rail mismatch",
        message: `${c.name} expects ~${nom} V (${c.input_voltage!.type}) but no supply or battery output matches available sources.`,
        affected_components: [c.id],
      });
    }
    if (unmatched.length > 1) {
      warnings.push({
        code: WARNING_CODES.MISSING_VOLTAGE_CONVERSION,
        severity: "critical",
        title: "Missing voltage conversion",
        message:
          "One or more loads do not match available output rails. Add appropriate DC-DC converters or separate supplies and document the power architecture.",
        affected_components: unmatched.map((c) => c.id),
      });
    }
  }

  const railsNeeded = new Set(
    consumers
      .filter((c) => c.input_voltage?.type === "DC")
      .map((c) => c.input_voltage!.nominal_v ?? c.input_voltage!.min_v),
  );
  if (railsNeeded.size > 1 && !battery12) {
    warnings.push({
      code: WARNING_CODES.MISSING_VOLTAGE_CONVERSION,
      severity: "warning",
      title: "Multiple DC voltage rails",
      message: `Loads require ${railsNeeded.size} distinct DC rails. Verify converters, fusing, and labeling for each rail.`,
    });
  }

  return {
    section: {
      total_typical_w,
      total_max_w,
      warnings,
    },
    warnings,
  };
}
