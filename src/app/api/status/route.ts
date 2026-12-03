import { connection } from "next/server";
import { aiModel, hasAiCredentials } from "@/lib/ai-config";

/**
 * Status koneksi AI untuk UI: "live" bila ANTHROPIC_API_KEY terisi di server, selain itu "demo".
 * connection() memaksa handler ini berjalan saat permintaan masuk, bukan di-prerender saat build,
 * supaya perubahan environment di hosting langsung terbaca.
 */
export async function GET() {
  await connection();
  const live = hasAiCredentials();
  return Response.json(
    { mode: live ? "live" : "demo", model: live ? aiModel() : null },
    { headers: { "Cache-Control": "no-store" } },
  );
}
