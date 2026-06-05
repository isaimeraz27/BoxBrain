import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import type { AIReport, AnalysisResult, Project } from "../types/index.js";
import { aiReportSchema } from "../schemas/ai-report.schema.js";
import { buildSystemPrompt } from "./system-prompt.js";
import { buildUserPrompt } from "./user-prompt.js";
import { getAnthropicConfig } from "./config.js";

/**
 * Generate a structured design-review report via Anthropic Claude (Opus by default).
 * Returns null when API key is missing, parsing fails, or the request errors —
 * callers should fall back to `generateFallbackReport`.
 */
export async function callAnthropicForReport(
  project: Project,
  analysis: AnalysisResult,
): Promise<AIReport | null> {
  const config = getAnthropicConfig();
  if (!config.enabled || !config.apiKey) {
    return null;
  }

  const client = new Anthropic({ apiKey: config.apiKey });

  try {
    const message = await client.messages.parse({
      model: config.model,
      max_tokens: config.maxTokens,
      system: buildSystemPrompt(),
      messages: [
        {
          role: "user",
          content: buildUserPrompt({
            project,
            components: project.components,
            analysis,
          }),
        },
      ],
      output_config: {
        format: zodOutputFormat(aiReportSchema),
      },
    });

    if (!message.parsed_output) {
      console.error("[anthropic-report] Response missing parsed_output");
      return null;
    }

    return message.parsed_output;
  } catch (error) {
    console.error("[anthropic-report] Report generation failed:", error);
    return null;
  }
}
