import type { AnalysisResult } from "../src/types";

/** Flat report shape rendered by the Report tab. */
export type UiReport = NonNullable<AnalysisResult["report"]>;

/** API / AIReport payload (canonical server shape). */
export type ApiReportPayload = {
  executive_summary: string;
  verdict?: { headline: string; status?: string; confidence?: string };
  top_risks: Array<string | { title: string; explanation?: string }>;
  sections?: {
    compatibility?: { summary?: string; key_findings?: string[] };
  };
  compatibility_analysis?: string;
  wiring_recommendations: string[];
  layout_recommendations: string[];
  missing_information: string[];
  assumptions?: string[];
  open_questions?: string[];
  disclaimer?: string;
};

export function mapApiReportToUi(report: ApiReportPayload): UiReport {
  const top_risks = report.top_risks.map((r) =>
    typeof r === "string"
      ? r
      : [r.title, r.explanation].filter(Boolean).join(" — "),
  );

  const compatibility =
    report.compatibility_analysis ??
    [
      report.sections?.compatibility?.summary,
      ...(report.sections?.compatibility?.key_findings ?? []),
    ]
      .filter(Boolean)
      .join(" ");

  const final_verdict =
    report.verdict?.headline ??
    report.executive_summary.split(".").slice(0, 1).join(".") ??
    "";

  return {
    executive_summary: report.executive_summary,
    top_risks,
    compatibility_analysis: compatibility,
    wiring_recommendations: report.wiring_recommendations ?? [],
    layout_recommendations: report.layout_recommendations ?? [],
    missing_information: report.missing_information ?? [],
    final_verdict,
  };
}
