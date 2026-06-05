import {
  ReportValidationError,
  generateReport,
  validateReportRequest,
} from "../../../../../src/api/report-handler";
import { exportDesignPacket } from "../../../../../src/report/markdown-export";
import { mapApiReportToUi } from "@/lib/report-ui";

export const maxDuration = 120;

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: "invalid_json", message: "Request body must be JSON." },
      { status: 400 },
    );
  }

  const validated = validateReportRequest(body);
  if (!validated.ok) {
    return Response.json({ error: validated.error }, { status: 400 });
  }

  try {
    const { report, source } = await generateReport(
      validated.project,
      validated.analysis,
    );
    const markdown_export = exportDesignPacket(
      validated.project,
      validated.analysis,
      report,
    );
    const uiReport = mapApiReportToUi(report);

    return Response.json({
      report: uiReport,
      ai_report: report,
      markdown_export,
      source,
      executive_summary: report.executive_summary,
      top_risks: uiReport.top_risks,
      compatibility_analysis: uiReport.compatibility_analysis,
      wiring_recommendations: report.wiring_recommendations,
      layout_recommendations: report.layout_recommendations,
      missing_information: report.missing_information,
      final_verdict: uiReport.final_verdict,
    });
  } catch (err) {
    if (err instanceof ReportValidationError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      {
        error: "report_failed",
        message: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
