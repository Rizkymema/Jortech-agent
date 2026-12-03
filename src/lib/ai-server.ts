import Anthropic from "@anthropic-ai/sdk";
import { FALLBACK_BETA, hasAiCredentials, resolveModel, supportsEffort, supportsFallback } from "./ai-config";
import { creditsFor, getModel } from "./models";
import { demoReply, getSystemPrompt } from "./personas";

/** Batas keluaran per jawaban. Endpoint terbuka, jadi dibatasi agar biaya tetap terkendali. */
export const MAX_OUTPUT_TOKENS = 16_000;

/** Parameter permintaan Claude untuk satu model. Dipakai bersama oleh /api/generate dan server MCP. */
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

export type Generated = {
  text: string;
  mode: "live" | "demo";
  usage: { model: string; inputTokens: number; outputTokens: number; credits: number } | null;
};

/** Pesan galat yang aman ditampilkan ke pengguna (dilempar oleh generateText). */
export class AiError extends Error {}

/**
 * Satu jawaban utuh dari sebuah persona (agent:*, tool:*, studio:*), tanpa streaming ke klien.
 * Dipakai server MCP. Tanpa ANTHROPIC_API_KEY mengembalikan jawaban demo.
 */
export async function generateText({
  persona,
  content,
  model: requestedModel,
  signal,
}: {
  persona: string;
  content: string;
  model?: string;
  signal?: AbortSignal;
}): Promise<Generated> {
  const system = getSystemPrompt(persona);
  if (!system) throw new AiError("Persona tidak dikenal.");
  const model = resolveModel(requestedModel);
  if (!model) throw new AiError("Model tidak tersedia. Gunakan jorgtech_models untuk melihat daftar model.");

  if (!hasAiCredentials()) return { text: demoReply(persona, content), mode: "demo", usage: null };

  try {
    const client = new Anthropic();
    const final = await client.beta.messages
      .stream(claudeParams(model, system, [{ role: "user", content }]), { signal })
      .finalMessage();

    let text = final.content.flatMap((block) => (block.type === "text" ? [block.text] : [])).join("");
    if (final.stop_reason === "refusal") text += "\n\n_Permintaan ini tidak bisa diproses. Coba ubah pertanyaannya._";
    else if (final.stop_reason === "max_tokens") text += "\n\n_Jawaban terpotong karena terlalu panjang. Minta lanjutannya._";

    const u = final.usage;
    const inputTokens = u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
    const answeredBy = getModel(final.model) ? final.model : model;
    return {
      text,
      mode: "live",
      usage: { model: answeredBy, inputTokens, outputTokens: u.output_tokens, credits: creditsFor(answeredBy, inputTokens, u.output_tokens) },
    };
  } catch (error) {
    throw new AiError(describeError(error, model).message);
  }
}
