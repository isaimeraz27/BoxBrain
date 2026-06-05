export async function GET() {
  return Response.json({ ok: true, version: "0.1.0", service: "boxbrain-web" });
}
