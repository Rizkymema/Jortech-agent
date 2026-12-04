import Anthropic from "@anthropic-ai/sdk";
import { FALLBACK_BETA, supportsEffort, supportsFallback } from "./ai-config";
import { assertAiAllowed } from "./channel";

/** Batas keluaran per jawaban. Endpoint terbuka, jadi dibatasi agar biaya tetap terkendali. */
export const MAX_OUTPUT_TOKENS = 16_000;

/** Parameter permintaan Claude untuk satu model (dipakai jalur aplikasi). */
export function claudeParams(model: string, system: string, messages: Anthropic.MessageParam[]) {
  return {
    model,
    max_tokens: MAX_OUTPUT_TOKENS,
    system,
    messages,
    // Effort sedang: hemat tapi tetap cerdas. Fallback sisi-server bila classifier menolak (tidak ada di Haiku).
    ...(supportsEffort(model) ? { output_config: { effort: "medium" as const } } : {}),
    ...(supportsFallback(model) ? { betas: [FALLBACK_BETA], fallbacks: "default" as const } : {}),
  };
}

/**
 * SATU-SATUNYA tempat server memanggil model AI. Dijaga pengaman jalur: hanya boleh dari jalur aplikasi
 * (sesi login). Dari jalur MCP atau tanpa konteks jalur, langsung melempar ChannelError sebelum ada request ke API.
 */
export function createClaudeStream(model: string, system: string, messages: Anthropic.MessageParam[], signal?: AbortSignal) {
  assertAiAllowed();
  const client = new Anthropic();
  return client.beta.messages.stream(claudeParams(model, system, messages), { signal });
}

/** Ubah error Claude API menjadi status HTTP + pesan yang ramah untuk pengguna. */
export function describeError(error: unknown, model: string): { status: number; message: string } {
  if (error instanceof Anthropic.AuthenticationError) {
    return { status: 500, message: "Kunci API Claude tidak valid. Periksa ANTHROPIC_API_KEY di environment server." };
  }
  if (error instanceof Anthropic.PermissionDeniedError) {
    return { status: 500, message: "Kunci API tidak punya izin untuk model ini. Periksa akses model di console.anthropic.com." };
  }
  if (error instanceof Anthropic.NotFoundError) {
    return { status: 500, message: `Model "${model}" tidak ditemukan. Periksa ANTHROPIC_MODEL.` };
  }
  if (error instanceof Anthropic.BadRequestError) {
    if (/credit balance/i.test(error.message)) {
      return { status: 503, message: "Saldo akun Anthropic habis. Isi saldo di console.anthropic.com (menu Billing)." };
    }
    console.error("[ai] permintaan ditolak:", error.status, error.message);
    return { status: 400, message: "Permintaan ditolak oleh layanan AI. Coba ubah pertanyaannya." };
  }
  if (error instanceof Anthropic.RateLimitError) {
    return { status: 429, message: "Batas permintaan Claude tercapai. Tunggu sebentar lalu coba lagi." };
  }
  if (error instanceof Anthropic.APIError) {
    console.error("[ai]", error.status, error.message);
    return { status: 503, message: `Layanan AI sedang padat atau bermasalah (kode ${error.status ?? "?"}). Coba lagi nanti.` };
  }
  console.error("[ai]", error);
  return { status: 502, message: "Koneksi ke layanan AI gagal. Coba lagi." };
}
