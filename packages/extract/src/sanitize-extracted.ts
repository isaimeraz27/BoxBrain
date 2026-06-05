import type { Component } from "@boxbrain/core";
import { MountingSchema } from "@boxbrain/core";

type Confidence = NonNullable<Component["extraction_confidence"]>;

const CONFIDENCE_VALUES: Confidence[] = ["high", "medium", "low"];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Remove null entries and empty objects so Zod optional fields pass. */
export function deepStripNulls(value: unknown): unknown {
  if (value === null || value === undefined) return undefined;
  if (Array.isArray(value)) {
    const items = value
      .map(deepStripNulls)
      .filter((item) => item !== undefined);
    return items;
  }
  if (isPlainObject(value)) {
    const out: Record<string, unknown> = {};
    for (const [key, child] of Object.entries(value)) {
      const cleaned = deepStripNulls(child);
      if (cleaned === undefined) continue;
      if (isPlainObject(cleaned) && Object.keys(cleaned).length === 0) continue;
      out[key] = cleaned;
    }
    return out;
  }
  return value;
}

export function coerceExtractionConfidence(value: unknown): Confidence | undefined {
  if (typeof value === "string") {
    const lower = value.toLowerCase();
    if (CONFIDENCE_VALUES.includes(lower as Confidence)) return lower as Confidence;
  }
  if (typeof value === "number" && Number.isFinite(value)) {
    if (value >= 0.75) return "high";
    if (value >= 0.45) return "medium";
    return "low";
  }
  return undefined;
}

function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string") {
    const n = Number(value.replace(/[^\d.-]/g, ""));
    if (Number.isFinite(n)) return n;
  }
  return undefined;
}

function parseDimensionsFromString(text: string): { width: number; height: number; depth: number } | null {
  const normalized = text.replace(/×/g, "x").replace(/\*/g, "x");
  const triple =
    normalized.match(/(\d+(?:\.\d+)?)\s*(?:mm)?\s*x\s*(\d+(?:\.\d+)?)\s*(?:mm)?\s*x\s*(\d+(?:\.\d+)?)\s*mm?/i) ??
    normalized.match(/(\d+(?:\.\d+)?)\s*mm?\s*x\s*(\d+(?:\.\d+)?)\s*mm?\s*x\s*(\d+(?:\.\d+)?)\s*mm?/i);
  if (!triple) return null;
  return {
    width: Number(triple[1]),
    height: Number(triple[2]),
    depth: Number(triple[3]),
  };
}

function normalizeDimensions(
  raw: unknown,
  missing: string[],
): { width: number; height: number; depth: number } | undefined {
  if (!isPlainObject(raw)) return undefined;

  let width = toFiniteNumber(raw.width);
  let height = toFiniteNumber(raw.height);
  let depth = toFiniteNumber(raw.depth);

  if (
    (width !== undefined && width <= 0) ||
    (height !== undefined && height <= 0) ||
    (depth !== undefined && depth <= 0)
  ) {
    width = undefined;
    height = undefined;
    depth = undefined;
  }

  if (width === undefined && height === undefined && depth === undefined) {
    const combined =
      typeof raw.size === "string"
        ? raw.size
        : typeof raw.dimensions === "string"
          ? raw.dimensions
          : undefined;
    if (combined) {
      const parsed = parseDimensionsFromString(combined);
      if (parsed) return parsed;
    }
    return undefined;
  }

  const partial =
    width === undefined || height === undefined || depth === undefined;
  if (partial) {
    missing.push("dimensions_mm");
    const fallback = 100;
    return {
      width: width ?? fallback,
      height: height ?? fallback,
      depth: depth ?? fallback,
    };
  }

  return { width: width!, height: height!, depth: depth! };
}

function normalizeOperatingTemp(
  raw: unknown,
): { min: number; max: number } | undefined {
  if (!isPlainObject(raw)) return undefined;
  const min = toFiniteNumber(raw.min);
  const max = toFiniteNumber(raw.max);
  if (min === undefined || max === undefined) return undefined;
  return { min, max };
}

function mergeMissing(
  existing: unknown,
  added: string[],
): string[] | undefined {
  const base = Array.isArray(existing)
    ? existing.filter((x): x is string => typeof x === "string")
    : [];
  const merged = [...new Set([...base, ...added])];
  return merged.length > 0 ? merged : undefined;
}

const MOUNTING_ALIASES: Record<string, Component["mounting"]> = {
  din: "DIN rail",
  "din rail": "DIN rail",
  wall: "wall",
  "wall mount": "wall",
  panel: "panel",
  rack: "rack",
  vesa: "panel",
  desk: "unknown",
};

function normalizeMounting(value: unknown): Component["mounting"] | undefined {
  if (typeof value === "string") {
    const direct = MountingSchema.safeParse(value);
    if (direct.success) return direct.data;
    const alias = MOUNTING_ALIASES[value.toLowerCase().trim()];
    if (alias) return alias;
    if (/din/i.test(value)) return "DIN rail";
    if (/wall|vesa/i.test(value)) return "wall";
    return undefined;
  }
  if (isPlainObject(value) && typeof value.type === "string") {
    return normalizeMounting(value.type);
  }
  return undefined;
}

function dropInvalidNestedObjects(base: Record<string, unknown>): void {
  const objectFields = [
    "input_voltage",
    "output_voltage",
    "operating_temp_c",
    "dimensions_mm",
  ] as const;
  for (const key of objectFields) {
    const value = base[key];
    if (value !== undefined && !isPlainObject(value)) {
      delete base[key];
    }
  }
  const mounting = normalizeMounting(base.mounting);
  if (mounting) base.mounting = mounting;
  else delete base.mounting;
}

/**
 * Coerce model JSON into something close to ComponentSchema before Zod parse.
 */
export function sanitizeExtractedComponent(
  raw: Record<string, unknown>,
): Record<string, unknown> {
  const missing: string[] = [];
  const stripped = deepStripNulls(raw);
  const base = isPlainObject(stripped) ? { ...stripped } : {};
  dropInvalidNestedObjects(base);

  const dimensions = normalizeDimensions(base.dimensions_mm, missing);
  if (!dimensions) {
    missing.push("dimensions_mm");
    base.dimensions_mm = { width: 100, height: 100, depth: 100 };
  } else {
    base.dimensions_mm = dimensions;
  }

  const operating = normalizeOperatingTemp(base.operating_temp_c);
  if (operating) {
    base.operating_temp_c = operating;
  } else {
    delete base.operating_temp_c;
  }

  const confidence = coerceExtractionConfidence(base.extraction_confidence);
  if (confidence) {
    base.extraction_confidence = confidence;
  } else {
    delete base.extraction_confidence;
    if (missing.length > 0) base.extraction_confidence = "low";
  }

  if (missing.length > 0) {
    base.extraction_fields_missing = mergeMissing(base.extraction_fields_missing, missing);
    if (!base.extraction_confidence || base.extraction_confidence === "high") {
      base.extraction_confidence = missing.includes("dimensions_mm") ? "low" : "medium";
    }
  }

  if (typeof base.quantity !== "number" || !Number.isFinite(base.quantity)) {
    base.quantity = 1;
  }

  if (typeof base.product_image_url === "string" && !base.product_image_url.startsWith("http")) {
    delete base.product_image_url;
  }

  if (typeof base.mesh_url === "string" && !base.mesh_url.startsWith("http")) {
    delete base.mesh_url;
  }

  return base;
}
