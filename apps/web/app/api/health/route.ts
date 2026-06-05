import { isAnthropicConfigured } from "../../../../../src/ai/config";
import { isSupabaseConfigured } from "../../../../../src/db/config";

export async function GET() {
  return Response.json({
    ok: true,
    version: "0.1.0",
    service: "boxbrain-web",
    integrations: {
      anthropic: isAnthropicConfigured(),
      supabase: isSupabaseConfigured(),
    },
  });
}
