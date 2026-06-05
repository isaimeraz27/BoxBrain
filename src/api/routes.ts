/**
 * BoxBrain API route registry and handler wiring for Next.js App Router.
 *
 * Wire each entry in app/api/.../route.ts to the corresponding handler, e.g.:
 *
 *   import { handleAnalyze } from "@/api/analyze-handler";
 *   export async function POST(req: Request) {
 *     const body = await req.json();
 *     const analysis = handleAnalyze(body);
 *     return Response.json({ analysis });
 *   }
 */

import { handleAnalyze, AnalyzeValidationError } from "./analyze-handler";
import { handleReport, ReportValidationError } from "./report-handler";
import type {
  AnalyzeAndReportResponse,
  AnalyzeRequest,
  AnalyzeResponse,
  ReportRequest,
  ReportResponse,
} from "./types";

export const HTTP_METHOD = "POST" as const;

export type ApiRouteId = "extract" | "analyze" | "report" | "analyze-and-report";

export type ApiRouteDefinition = {
  id: ApiRouteId;
  /** App Router path (no trailing slash) */
  path: string;
  method: typeof HTTP_METHOD;
  summary: string;
  requestType: string;
  responseType: string;
};

export const API_ROUTES: Record<ApiRouteId, ApiRouteDefinition> = {
  extract: {
    id: "extract",
    path: "/api/extract",
    method: HTTP_METHOD,
    summary: "Extract Component specs from product URLs via Claude.",
    requestType: "ExtractRequest",
    responseType: "ExtractResponse",
  },
  analyze: {
    id: "analyze",
    path: "/api/analyze",
    method: HTTP_METHOD,
    summary: "Run deterministic rules engine on a project; returns AnalysisResult.",
    requestType: "AnalyzeRequest",
    responseType: "AnalyzeResponse",
  },
  report: {
    id: "report",
    path: "/api/report",
    method: HTTP_METHOD,
    summary:
      "Generate AI design-review report from project + prior analysis (Claude Opus or fallback templates).",
    requestType: "ReportRequest",
    responseType: "ReportResponse",
  },
  "analyze-and-report": {
    id: "analyze-and-report",
    path: "/api/analyze-and-report",
    method: HTTP_METHOD,
    summary: "Convenience: analyze then report in one call.",
    requestType: "AnalyzeAndReportRequest",
    responseType: "AnalyzeAndReportResponse",
  },
};

export function listApiRoutes(): ApiRouteDefinition[] {
  return Object.values(API_ROUTES);
}

function validationErrorResponse(err: AnalyzeValidationError | ReportValidationError): Response {
  return Response.json({ error: err.message }, { status: err.status });
}

/** POST /api/analyze */
export async function routeAnalyze(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as AnalyzeRequest | ProjectPayload;
    const analysis = handleAnalyze(body);
    const response: AnalyzeResponse = { analysis };
    return Response.json(response);
  } catch (err) {
    if (err instanceof AnalyzeValidationError) {
      return validationErrorResponse(err);
    }
    throw err;
  }
}

/** POST /api/report */
export async function routeReport(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as ReportRequest;
    const report = await handleReport(body);
    const response: ReportResponse = { report };
    return Response.json(response);
  } catch (err) {
    if (err instanceof ReportValidationError) {
      return validationErrorResponse(err);
    }
    throw err;
  }
}

/** POST /api/analyze-and-report */
export async function routeAnalyzeAndReport(request: Request): Promise<Response> {
  try {
    const body = (await request.json()) as AnalyzeRequest | ProjectPayload;
    const analysis = handleAnalyze(body);
    const report = await handleReport({ project: extractProject(body), analysis });
    const response: AnalyzeAndReportResponse = { analysis, report };
    return Response.json(response);
  } catch (err) {
    if (err instanceof AnalyzeValidationError || err instanceof ReportValidationError) {
      return validationErrorResponse(err);
    }
    throw err;
  }
}

/** Accept { project } wrapper or bare Project in analyze endpoints */
type ProjectPayload = { project: import("./types").Project };

function extractProject(body: AnalyzeRequest | ProjectPayload): import("./types").Project {
  if (body && typeof body === "object" && "project" in body && body.project) {
    return body.project;
  }
  return body as unknown as import("./types").Project;
}

/** Map route id → handler for dynamic route registration */
export const ROUTE_HANDLERS: Record<ApiRouteId, (req: Request) => Promise<Response>> = {
  analyze: routeAnalyze,
  report: routeReport,
  "analyze-and-report": routeAnalyzeAndReport,
};
