import Anthropic from "@anthropic-ai/sdk";
import { ComponentSchema, type Component } from "@boxbrain/core";
import type { FetchedPage } from "./fetch-page.js";
import { extractImageCatalog, type ImageCandidate } from "./extract-images.js";
import {
  extractJsonLdImages,
  formatParsedContentForPrompt,
  parsePageContent,
} from "./parse-page-content.js";
import { enrichExtractedComponent } from "./enrich-component.js";
import { sanitizeExtractedComponent } from "./sanitize-extracted.js";

function parseJsonFromModelText(text: string): unknown {
  const trimmed = text.trim();
  const fence = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fence ? fence[1].trim() : trimmed;
  return JSON.parse(raw);
}

export type ExtractLinkInput = {
  url: string;
  quantity?: number;
  /** Optional override when fetch is blocked */
  page_text?: string;
};

export type ExtractLinkResult = {
  component: Component;
  /** Ranked product images from page markup + JSON-LD (for mesh pipeline / picker UI). */
  image_candidates: ImageCandidate[];
  page_title: string;
  final_url: string;
};

function slugFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const slug = u.pathname.split("/").filter(Boolean).pop() ?? u.hostname;
    return slug.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 40) || "component";
  } catch {
    return `component-${Date.now()}`;
  }
}

function buildExtractionPrompt(input: {
  url: string;
  structuredContent: string;
  plainText: string;
  imageCandidates: ImageCandidate[];
  quantity: number;
}): string {
  return `Extract hardware product specifications for BoxBrain assembly review.

Product URL: ${input.url}
Quantity requested: ${input.quantity}

Candidate product images (pick the best one for product_image_url, or omit if unsure):
${input.imageCandidates.map((c, i) => `${i + 1}. [${c.source} score=${c.score}] ${c.url}`).join("\n")}

Structured content parsed from the product page (tables, JSON-LD, specs — prefer this):
---
${input.structuredContent.slice(0, 40_000)}
---

Plain page text (fallback; may include navigation noise):
---
${input.plainText.slice(0, 25_000)}
---

Rules:
- Set id to a short slug derived from the product name (lowercase, hyphens).
- Set source_url to the product URL.
- Set product_image_url to the best candidate image URL from the list above, or omit if none are clearly the product.
- dimensions_mm are required: width, height, depth in millimeters from specs (e.g. "159mm x 155mm x 57mm" → width 159, height 155, depth 57). Convert inches if needed.
- Omit optional nested fields entirely when unknown — never use null.
- extraction_confidence must be exactly one of: "high", "medium", "low" (not a number).
- Fill every field you can find on the page: typical_power_w, max_power_w, input_voltage, operating_temp_c, ip_rating, weight_kg, port_count, poe_*, ports (string array), mounting.
- Do NOT invent values not supported by the page text — omit unknown fields.
- For power_supply: output_power_w is rated DC output watts; max_power_w is often self-consumption only.
- List still-unknown important fields in extraction_fields_missing.
- category must be one of: compute, camera, router, switch, battery, power_supply, fan, sensor, relay, enclosure, other.
- Use category "enclosure" ONLY when the product itself is a box, cabinet, or housing. Cameras, computers, switches, PSUs, etc. are components that go inside an enclosure — classify them by what they are (e.g. axis.com dome cameras → camera, Jetson/NUC → compute).`;
}

export async function extractComponentFromPage(
  page: FetchedPage,
  input: ExtractLinkInput,
  config: { apiKey: string; model: string; maxTokens: number },
): Promise<ExtractLinkResult> {
  const quantity = input.quantity ?? 1;
  const parsedContent = parsePageContent(page.html, page.title);
  const jsonLdImages = extractJsonLdImages(parsedContent.json_ld);
  const image_candidates = extractImageCatalog(page.html, page.finalUrl, jsonLdImages);
  const structuredContent = formatParsedContentForPrompt(parsedContent);

  const client = new Anthropic({ apiKey: config.apiKey });
  const message = await client.messages.create({
    model: config.model,
    max_tokens: config.maxTokens,
    system: `You are BoxBrain's component spec extractor. Reply with a single JSON object only (no markdown). Required: id, name, category, quantity, dimensions_mm {width,height,depth}. Optional: power/poe/temp/mounting fields, product_image_url, extraction_confidence ("high"|"medium"|"low"), extraction_fields_missing (string array). Omit unknown fields — do not use null. Never fabricate specs. The "enclosure" category is only for enclosure/housing products — not cameras, compute, or other parts that mount inside a box.`,
    messages: [
      {
        role: "user",
        content: buildExtractionPrompt({
          url: page.finalUrl,
          structuredContent,
          plainText: input.page_text ?? page.text,
          imageCandidates: image_candidates,
          quantity,
        }),
      },
    ],
  });

  const textBlock = message.content.find((b) => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("AI extraction returned no text");
  }

  const raw = parseJsonFromModelText(textBlock.text) as Record<string, unknown>;
  const componentInput = sanitizeExtractedComponent({
    ...raw,
    quantity,
    source_url: page.finalUrl,
    id: typeof raw.id === "string" ? raw.id : slugFromUrl(page.finalUrl),
  });

  const parsed = ComponentSchema.safeParse(componentInput);
  if (!parsed.success) {
    const paths = parsed.error.issues.map((i) => i.path.join(".") || "(root)").join(", ");
    throw new Error(
      `Extracted component failed validation (${paths}): ${parsed.error.issues.map((i) => i.message).join("; ")}`,
    );
  }

  let component: Component = parsed.data;

  component = await enrichExtractedComponent(
    component,
    {
      url: page.finalUrl,
      pageTitle: page.title,
      structuredContent,
    },
    config,
  );

  return {
    component,
    image_candidates,
    page_title: page.title,
    final_url: page.finalUrl,
  };
}

export async function extractFromUrl(
  input: ExtractLinkInput,
  config: { apiKey: string; model: string; maxTokens: number },
  fetchPage: (url: string) => Promise<FetchedPage>,
): Promise<ExtractLinkResult> {
  const page = await fetchPage(input.url);
  return extractComponentFromPage(page, input, config);
}
