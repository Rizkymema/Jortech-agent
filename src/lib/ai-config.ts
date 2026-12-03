/**
 * Konfigurasi AI yang dibaca dari environment server (tidak pernah dikirim ke browser).
 *
 *   ANTHROPIC_API_KEY        kunci Claude API (wajib untuk mode live)
 *   ANTHROPIC_MODEL          opsional, model bawaan (default claude-opus-5-5); pengguna bisa memilih model
 *                            lain dari katalog di src/lib/models.ts lewat pemilih model di dashboard
 *   AI_RATE_LIMIT_PER_MIN    opsional, batas permintaan per IP per menit (default 20)
 */

import { DEFAULT_MODEL_ID, MODELS } from "./models";

/** Model yang mendukung fallback sisi-server (beta). Haiku 5.5 tidak punya fallback. */
const FALLBACK_MODELS = new Set([
  "claude-fable-5-2",
  "claude-fable-5-1",
  "claude-opus-5-5",
  "claude-opus-5",
  "claude-sonnet-5-5",
]);

/** Model yang menerima parameter output_config.effort. Model lain dipanggil tanpa parameter tambahan. */
const EFFORT_MODELS = new Set([...FALLBACK_MODELS, "claude-haiku-5-5"]);

export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

/** Model bawaan server: ANTHROPIC_MODEL bila diisi, selain itu claude-opus-5-5. */
export function aiModel(): string {
  return process.env.ANTHROPIC_MODEL?.trim() || DEFAULT_MODEL_ID;
}

/**
 * Tentukan model untuk satu permintaan. Kosong berarti bawaan server; selain itu harus ada di katalog
 * (src/lib/models.ts), supaya pengunjung tidak bisa meminta model sembarangan yang lebih mahal.
 * Mengembalikan null bila model tidak diizinkan.
 */
export function resolveModel(requested: unknown): string | null {
  if (requested === undefined || requested === null || requested === "") return aiModel();
  if (typeof requested !== "string") return null;
  return MODELS.some((m) => m.id === requested) ? requested : null;
}

export function supportsFallback(model: string): boolean {
  return FALLBACK_MODELS.has(model);
}

export function supportsEffort(model: string): boolean {
  return EFFORT_MODELS.has(model);
}

export function hasAiCredentials(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY?.trim() || process.env.ANTHROPIC_AUTH_TOKEN?.trim());
}

export function rateLimitPerMinute(): number {
  const n = Number(process.env.AI_RATE_LIMIT_PER_MIN);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 20;
}
