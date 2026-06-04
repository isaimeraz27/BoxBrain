import type { AnalysisResult } from "../types/analysis.js";
import type { Component } from "../types/component.js";
import type { Project } from "../types/project.js";

export type BuildUserPromptInput = {
  project: Project;
  components: Component[];
  analysis: AnalysisResult;
};

/**
 * Strips components from project copy so BOM is not duplicated awkwardly in JSON.
 */
function projectWithoutComponents(project: Project): Omit<Project, "components"> {
  const { components: _components, ...rest } = project;
  return rest;
}

/**
 * Builds the user message for OpenAI after deterministic analysis completes.
 * Serializes full context as JSON for structured-output parsing.
 */
export function buildUserPrompt({
  project,
  components,
  analysis,
}: BuildUserPromptInput): string {
  const context = {
    project: projectWithoutComponents(project),
    components,
    analysis,
  };

  return `Analyze the following hardware assembly and return the design-review JSON per the schema.

## Your tasks

- Summarize whether this hardware assembly is likely buildable
- Explain the main compatibility risks
- Explain power, PoE, battery, physical fit, thermal, and environment issues using the analysis numbers
- Provide practical wiring and layout recommendations
- Identify missing specs or assumptions
- Provide a final verdict consistent with analysis.summary and buildability_score

## Rules (mandatory)

- Do not invent specifications
- Do not claim the design is certified or production-ready
- Do not override deterministic calculations
- Clearly separate facts, assumptions, and recommendations
- Use concise, practical language for hardware integrators
- Reference warning \`code\` values from analysis in top_risks.warning_codes when explaining risks

## Context (JSON)

\`\`\`json
${JSON.stringify(context, null, 2)}
\`\`\`
`.trim();
}
