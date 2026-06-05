import type { Component } from "@boxbrain/core";
import type { ExtractLinkInput, ExtractLinkResult } from "./extract-component.js";
import { extractFromUrl } from "./extract-component.js";
import { fetchPage } from "./fetch-page.js";
import type { FetchedPage } from "./fetch-page.js";

export type ExtractBatchResult = {
  components: Component[];
  extractions: Array<{
    url: string;
    ok: boolean;
    result?: ExtractLinkResult;
    error?: string;
  }>;
};

export async function extractLinksBatch(
  links: ExtractLinkInput[],
  config: { apiKey: string; model: string; maxTokens: number },
): Promise<ExtractBatchResult> {
  const extractions: ExtractBatchResult["extractions"] = [];
  const components: Component[] = [];

  for (const link of links) {
    try {
      const result = await extractFromUrl(link, config, fetchPage);
      components.push(result.component);
      extractions.push({ url: link.url, ok: true, result });
    } catch (err) {
      extractions.push({
        url: link.url,
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { components, extractions };
}
