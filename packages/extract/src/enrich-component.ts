import Anthropic from "@anthropic-ai/sdk";
import type { Component } from "@boxbrain/core";
import { ComponentSchema } from "@boxbrain/core";
import { sanitizeExtractedComponent } from "./sanitize-extracted.js";

function parseJsonFromModelText(text: string): unknown {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence ? fence[1].trim() : trimmed;
  return JSON.parse(raw);
}

export type ComponentEnrichment = {
  role_summary: string;
  integration_hints: string[];
  ports?: string[];
  /** Only fields explicitly supported by the product page or datasheet text */
  supplemental_specs?: Partial<{
    typical_power_w: number;
    max_power_w: number;
    input_voltage: Component["input_voltage"];
    operating_temp_c: Component["operating_temp_c"];
    ip_rating: string;
    weight_kg: number;
    port_count: number;
    poe_required: boolean;
    poe_budget_w: number;
  }>;
};

function mergeEnrichment(base: Component, enrichment: ComponentEnrichment): Component {
  const notes = [...(base.notes ?? [])];
  if (enrichment.role_summary) {
    notes.unshift(`Role: ${enrichment.role_summary}`);
  }
  for (const hint of enrichment.integration_hints ?? []) {
    if (hint.trim()) notes.push(`Integration: ${hint.trim()}`);
  }

  const merged: Record<string, unknown> = { ...base, notes: notes.length ? notes : undefined };

  if (enrichment.ports?.length && !base.ports?.length) {
    merged.ports = enrichment.ports;
  }

  const sup = enrichment.supplemental_specs;
  if (sup) {
    if (sup.typical_power_w !== undefined && base.typical_power_w === undefined) {
      merged.typical_power_w = sup.typical_power_w;
    }
    if (sup.max_power_w !== undefined && base.max_power_w === undefined) {
      merged.max_power_w = sup.max_power_w;
    }
    if (sup.input_voltage && !base.input_voltage) {
      merged.input_voltage = sup.input_voltage;
    }
    if (sup.operating_temp_c && !base.operating_temp_c) {
      merged.operating_temp_c = sup.operating_temp_c;
    }
    if (sup.ip_rating && !base.ip_rating) merged.ip_rating = sup.ip_rating;
    if (sup.weight_kg !== undefined && base.weight_kg === undefined) {
      merged.weight_kg = sup.weight_kg;
    }
    if (sup.port_count !== undefined && base.port_count === undefined) {
      merged.port_count = sup.port_count;
    }
    if (sup.poe_required !== undefined && base.poe_required === undefined) {
      merged.poe_required = sup.poe_required;
    }
    if (sup.poe_budget_w !== undefined && base.poe_budget_w === undefined) {
      merged.poe_budget_w = sup.poe_budget_w;
    }
  }

  const sanitized = sanitizeExtractedComponent(merged);
  const parsed = ComponentSchema.safeParse(sanitized);
  return parsed.success ? parsed.data : base;
}

/**
 * Second-pass AI: product role, integration context, and page-grounded spec gaps.
 */
export async function enrichExtractedComponent(
  component: Component,
  context: {
    url: string;
    pageTitle: string;
    structuredContent: string;
  },
  config: { apiKey: string; model: string; maxTokens: number },
): Promise<Component> {
  const client = new Anthropic({ apiKey: config.apiKey });
  const message = await client.messages.create({
    model: config.model,
    max_tokens: Math.min(config.maxTokens, 4096),
    system: `You are BoxBrain's hardware integration analyst. Reply with JSON only. Explain what the product is for, how it fits in an edge/IoT assembly, and how it connects to other devices (compute, cameras, switches, cellular, power). Put only page-supported numbers in supplemental_specs — never guess electrical specs.`,
    messages: [
      {
        role: "user",
        content: `Product URL: ${context.url}
Page title: ${context.pageTitle}

Already extracted component JSON:
${JSON.stringify(component, null, 2)}

Page structured content:
---
${context.structuredContent.slice(0, 25_000)}
---

Return JSON:
{
  "role_summary": "1-2 sentences: what this device is and its primary job in an assembly",
  "integration_hints": ["how it connects to other parts", "power/network notes", "mounting context"],
  "ports": ["optional list like 2x GbE WAN/LAN, 1x USB"],
  "supplemental_specs": { optional fields ONLY if clearly stated on the page — same shape as component power/temp/voltage fields }
}`,
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    return component;
  }

  try {
    const raw = parseJsonFromModelText(textBlock.text) as ComponentEnrichment;
    if (!raw?.role_summary) return component;
    return mergeEnrichment(component, raw);
  } catch {
    return component;
  }
}
