import { type Component } from "@boxbrain/core";
import {
  extractLinksBatch,
  type ExtractLinkInput,
  type ImageCandidate,
} from "@boxbrain/extract";
import { getAnthropicConfig } from "../ai/config.js";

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
  image_candidates?: ImageCandidate[];
};

export type ExtractResult = {
  components: Component[];
  extractions: ExtractionMeta[];
  failed?: { url: string; error: string }[];
};

export class ExtractValidationError extends Error {
  readonly status = 400;
  constructor(message: string) {
    super(message);
    this.name = "ExtractValidationError";
  }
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

  if (links.length > 12) {
    return { ok: false, error: "Maximum 12 links per request" };
  }

  const page_text_by_url =
    record.page_text_by_url && typeof record.page_text_by_url === "object"
      ? (record.page_text_by_url as Record<string, string>)
      : undefined;

  return { ok: true, request: { links, page_text_by_url } };
}

export async function handleExtract(body: unknown): Promise<ExtractResult> {
  const config = getAnthropicConfig();
  if (!config.enabled || !config.apiKey) {
    throw new ExtractValidationError(
      "ANTHROPIC_API_KEY is required for link extraction",
    );
  }

  const validated = validateExtractRequest(body);
  if (!validated.ok) {
    throw new ExtractValidationError(validated.error);
  }

  const { links, page_text_by_url } = validated.request;
  const inputs: ExtractLinkInput[] = links.map((link) => ({
    url: link.url,
    quantity: link.quantity,
    page_text: page_text_by_url?.[link.url],
  }));

  const batch = await extractLinksBatch(inputs, {
    apiKey: config.apiKey,
    model: config.model,
    maxTokens: Math.min(config.maxTokens, 8192),
  });

  const extractions: ExtractionMeta[] = batch.extractions.map((e) => {
    if (e.ok && e.result) {
      const c = e.result.component;
      return {
        url: e.url,
        confidence: c.extraction_confidence ?? "low",
        fields_missing: c.extraction_fields_missing ?? [],
        validation_errors: [],
        image_candidates: e.result.image_candidates,
      };
    }
    return {
      url: e.url,
      confidence: "low",
      fields_missing: [],
      validation_errors: [e.error ?? "Extract failed"],
    };
  });

  const failed = batch.extractions
    .filter((e) => !e.ok)
    .map((e) => ({ url: e.url, error: e.error ?? "Extract failed" }));

  return {
    components: batch.components,
    extractions,
    ...(failed.length > 0 ? { failed } : {}),
  };
}
