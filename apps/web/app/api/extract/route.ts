import {
  ExtractValidationError,
  handleExtract,
} from "../../../../../src/api/extract-handler";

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

  try {
    const result = handleExtract(body);
    return Response.json(result);
  } catch (err) {
    if (err instanceof ExtractValidationError) {
      return Response.json({ error: err.message }, { status: err.status });
    }
    return Response.json(
      {
        error: "extract_failed",
        message: err instanceof Error ? err.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
