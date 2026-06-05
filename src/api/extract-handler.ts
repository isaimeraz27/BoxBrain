import {
  ComponentSchema,
  type Component,
} from "@boxbrain/core";
import { randomUUID } from "node:crypto";

export type ExtractLink = {
  url: string;
  quantity: number;
};

export type ExtractRequest = {
  links: ExtractLink[];
  page_text_by_url?: Record<string, string>;
};

export type ExtractionMeta = {
  url: string;
  confidence: "high" | "medium" | "low";
  fields_missing: string[];
  validation_errors: string[];
};

export type ExtractResult = {
  components: Component[];
  extractions: ExtractionMeta[];
  failed?: { url: string; error: string }[];
};

const REQUIRED_FIELDS = [
  "dimensions_mm",
  "input_voltage",
  "typical_power_w",
  "operating_temp_c",
] as const;

function nameFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop() ?? u.hostname;
    return last
      .replace(/[-_]+/g, " ")
      .replace(/\.[a-z]+$/i, "")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase())
      .slice(0, 60);
  } catch {
    return "Untitled component";
  }
}

function guessCategory(name: string, text: string): Component["category"] {
  const hay = `${name} ${text}`.toLowerCase();
  if (/\b(camera|ipc|bullet|dome|nvr)\b/.test(hay)) return "camera";
  if (/\b(switch|poe\+?)\b/.test(hay)) return "switch";
  if (/\b(router|gateway|modem|cellular)\b/.test(hay)) return "router";
  if (/\b(nuc|compute|jetson|raspberry|sbc|mini.?pc)\b/.test(hay)) return "compute";
  if (/\b(battery|lifepo|lithium|ups)\b/.test(hay)) return "battery";
  if (/\b(psu|power supply|adapter|converter)\b/.test(hay)) return "power_supply";
  if (/\b(fan|cooling)\b/.test(hay)) return "fan";
  if (/\b(sensor|detector)\b/.test(hay)) return "sensor";
  if (/\b(relay|contactor)\b/.test(hay)) return "relay";
  if (/\b(enclosure|cabinet|box|case)\b/.test(hay)) return "enclosure";
  return "other";
}

type ParsedSpecs = {
  dimensions?: { width: number; height: number; depth: number };
  typical_power_w?: number;
  max_power_w?: number;
  output_power_w?: number;
  battery_capacity_wh?: number;
  port_count?: number;
  poe_budget_w?: number;
  poe_required?: boolean;
  input_voltage?: Component["input_voltage"];
  operating_temp_c?: { min: number; max: number };
  ip_rating?: string;
  notes: string[];
};

function firstMatch(text: string, pattern: RegExp): string | undefined {
  const m = text.match(pattern);
  return m?.[1]?.trim();
}

function parseNumber(raw: string | undefined): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw.replace(/,/g, ""));
  return Number.isFinite(n) ? n : undefined;
}

function parseSpecs(text: string): ParsedSpecs {
  const notes: string[] = [];
  const lower = text.toLowerCase();

  const dimTriple =
    text.match(
      /(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*[x×]\s*(\d+(?:\.\d+)?)\s*mm/i,
    ) ??
    text.match(
      /(\d+(?:\.\d+)?)\s*mm\s*[x×]\s*(\d+(?:\.\d+)?)\s*mm\s*[x×]\s*(\d+(?:\.\d+)?)\s*mm/i,
    );

  const dimensions = dimTriple
    ? {
        width: Number(dimTriple[1]),
        height: Number(dimTriple[2]),
        depth: Number(dimTriple[3]),
      }
    : undefined;

  const typical_power_w = parseNumber(
    firstMatch(text, /typical(?:\s+power)?[:\s]+(\d+(?:\.\d+)?)\s*w/i) ??
      firstMatch(text, /(\d+(?:\.\d+)?)\s*w\s+typical/i),
  );

  const max_power_w = parseNumber(
    firstMatch(text, /max(?:imum)?(?:\s+power)?[:\s]+(\d+(?:\.\d+)?)\s*w/i),
  );

  const output_power_w = parseNumber(
    firstMatch(text, /output(?:\s+power)?[:\s]+(\d+(?:\.\d+)?)\s*w/i),
  );

  const battery_capacity_wh = parseNumber(
    firstMatch(text, /(\d+(?:\.\d+)?)\s*wh/i) ??
      firstMatch(text, /(\d+(?:\.\d+)?)\s*ah/i),
  );

  const port_count = parseNumber(firstMatch(text, /(\d+)\s*(?:x\s*)?(?:gbe|gigabit|ports?)/i));

  const poe_budget_w = parseNumber(
    firstMatch(text, /poe(?:\s+budget)?[:\s]+(\d+(?:\.\d+)?)\s*w/i),
  );

  const poe_required = /\bpoe\+?\b/i.test(text) && !/\bpoe budget\b/i.test(text);

  const voltageRange = text.match(
    /(\d+(?:\.\d+)?)\s*(?:–|-|to)\s*(\d+(?:\.\d+)?)\s*v/i,
  );
  const nominalV = parseNumber(firstMatch(text, /(\d+(?:\.\d+)?)\s*v(?:dc| dc)?/i));

  let input_voltage: Component["input_voltage"] | undefined;
  if (voltageRange) {
    input_voltage = {
      min_v: Number(voltageRange[1]),
      max_v: Number(voltageRange[2]),
      type: lower.includes("poe") ? "PoE" : "DC",
    };
  } else if (nominalV !== undefined) {
    input_voltage = {
      min_v: nominalV,
      max_v: nominalV,
      nominal_v: nominalV,
      type: lower.includes("poe") ? "PoE" : "DC",
    };
  }

  const tempRange = text.match(
    /(-?\d+(?:\.\d+)?)\s*(?:°|deg)?\s*c\s*(?:–|-|to)\s*(-?\d+(?:\.\d+)?)\s*(?:°|deg)?\s*c/i,
  );
  const operating_temp_c = tempRange
    ? { min: Number(tempRange[1]), max: Number(tempRange[2]) }
    : undefined;

  const ip_rating =
    firstMatch(text, /\b(IP\d{2})\b/i) ?? firstMatch(text, /\b(NEMA\s*\d+[A-Z]?)\b/i);

  if (text.trim()) {
    notes.push(text.trim().slice(0, 400));
  }

  return {
    dimensions,
    typical_power_w,
    max_power_w,
    output_power_w,
    battery_capacity_wh,
    port_count,
    poe_budget_w,
    poe_required: poe_required || undefined,
    input_voltage,
    operating_temp_c,
    ip_rating,
    notes,
  };
}

function fieldsMissing(component: Component): string[] {
  const missing: string[] = [];
  if (
    !component.dimensions_mm.width &&
    !component.dimensions_mm.height &&
    !component.dimensions_mm.depth
  ) {
    missing.push("dimensions_mm");
  }
  if (!component.input_voltage) missing.push("input_voltage");
  if (component.typical_power_w === undefined) missing.push("typical_power_w");
  if (!component.operating_temp_c) missing.push("operating_temp_c");
  return missing.length > 0 ? missing : [...REQUIRED_FIELDS].filter((field) => {
    if (field === "dimensions_mm") {
      return (
        !component.dimensions_mm.width &&
        !component.dimensions_mm.height &&
        !component.dimensions_mm.depth
      );
    }
    if (field === "input_voltage") return !component.input_voltage;
    if (field === "typical_power_w") return component.typical_power_w === undefined;
    if (field === "operating_temp_c") return !component.operating_temp_c;
    return false;
  });
}

function confidenceFrom(missing: string[], hasText: boolean): "high" | "medium" | "low" {
  if (missing.length === 0) return "high";
  if (hasText && missing.length <= 2) return "medium";
  return "low";
}

function buildComponent(
  link: ExtractLink,
  pageText: string | undefined,
): { component: Component; meta: ExtractionMeta } {
  const text = pageText ?? "";
  const parsed = parseSpecs(text);
  const name = nameFromUrl(link.url);
  const category = guessCategory(name, text);

  const component: Component = {
    id: `cmp-${randomUUID().slice(0, 8)}`,
    name,
    category,
    quantity: link.quantity > 0 ? link.quantity : 1,
    dimensions_mm: parsed.dimensions ?? { width: 0, height: 0, depth: 0 },
    source_url: link.url,
    notes: parsed.notes.length > 0 ? parsed.notes : undefined,
  };

  if (parsed.typical_power_w !== undefined) component.typical_power_w = parsed.typical_power_w;
  if (parsed.max_power_w !== undefined) component.max_power_w = parsed.max_power_w;
  if (parsed.output_power_w !== undefined) component.output_power_w = parsed.output_power_w;
  if (parsed.battery_capacity_wh !== undefined) {
    component.battery_capacity_wh = parsed.battery_capacity_wh;
  }
  if (parsed.port_count !== undefined) component.port_count = parsed.port_count;
  if (parsed.poe_budget_w !== undefined) component.poe_budget_w = parsed.poe_budget_w;
  if (parsed.poe_required) component.poe_required = true;
  if (parsed.input_voltage) component.input_voltage = parsed.input_voltage;
  if (parsed.operating_temp_c) component.operating_temp_c = parsed.operating_temp_c;
  if (parsed.ip_rating) component.ip_rating = parsed.ip_rating;

  const missing = fieldsMissing(component);
  component.extraction_fields_missing = missing;
  component.extraction_confidence = confidenceFrom(missing, text.length > 0);

  const validated = ComponentSchema.safeParse(component);
  const validation_errors = validated.success
    ? []
    : validated.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`);

  return {
    component: validated.success ? validated.data : component,
    meta: {
      url: link.url,
      confidence: component.extraction_confidence ?? "low",
      fields_missing: missing,
      validation_errors,
    },
  };
}

export function validateExtractRequest(
  body: unknown,
): { ok: true; request: ExtractRequest } | { ok: false; error: string } {
  if (!body || typeof body !== "object") {
    return { ok: false, error: "Request body must be a JSON object" };
  }
  const record = body as Record<string, unknown>;
  if (!Array.isArray(record.links) || record.links.length === 0) {
    return { ok: false, error: "Missing links array" };
  }

  const links: ExtractLink[] = [];
  for (const raw of record.links) {
    if (!raw || typeof raw !== "object") continue;
    const row = raw as Record<string, unknown>;
    const url = typeof row.url === "string" ? row.url.trim() : "";
    if (!url) continue;
    const quantity =
      typeof row.quantity === "number" && row.quantity > 0 ? row.quantity : 1;
    links.push({ url, quantity });
  }

  if (links.length === 0) {
    return { ok: false, error: "No valid links provided" };
  }

  const page_text_by_url =
    record.page_text_by_url && typeof record.page_text_by_url === "object"
      ? (record.page_text_by_url as Record<string, string>)
      : undefined;

  return { ok: true, request: { links, page_text_by_url } };
}

export function handleExtract(body: unknown): ExtractResult {
  const validated = validateExtractRequest(body);
  if (!validated.ok) {
    throw new ExtractValidationError(validated.error);
  }

  const { links, page_text_by_url } = validated.request;
  const components: Component[] = [];
  const extractions: ExtractionMeta[] = [];
  const failed: { url: string; error: string }[] = [];

  for (const link of links) {
    try {
      const pageText = page_text_by_url?.[link.url];
      const { component, meta } = buildComponent(link, pageText);
      components.push(component);
      extractions.push(meta);
    } catch (err) {
      failed.push({
        url: link.url,
        error: err instanceof Error ? err.message : "Extract failed",
      });
    }
  }

  return {
    components,
    extractions,
    ...(failed.length > 0 ? { failed } : {}),
  };
}

export class ExtractValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "ExtractValidationError";
  }
}
