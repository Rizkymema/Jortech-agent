/**
 * Katalog model Claude yang boleh dipilih pengguna, plus rumus kredit.
 * Dipakai bersama oleh server (validasi + hitung biaya) dan UI (pemilih + estimasi), jadi tidak
 * boleh mengimpor apa pun yang khusus server.
 *
 * Harga: USD per 1 juta token, harga API resmi Anthropic per 2026-11-03 (Haiku: prompt sampai 100K token).
 * Perbarui di sini bila harga berubah.
 */
export type ModelInfo = {
  id: string;
  label: string;
  tagline: string;
  inputPerMTok: number;
  outputPerMTok: number;
};

export const MODELS: ModelInfo[] = [
  { id: "claude-opus-5-5", label: "Opus 5.5", tagline: "Pintar dan seimbang, pilihan bawaan", inputPerMTok: 4, outputPerMTok: 20 },
  { id: "claude-sonnet-5-5", label: "Sonnet 5.5", tagline: "Cepat dan hemat untuk tugas harian", inputPerMTok: 2, outputPerMTok: 10 },
  { id: "claude-haiku-5-5", label: "Haiku 5.5", tagline: "Paling cepat dan paling murah", inputPerMTok: 0.1, outputPerMTok: 0.5 },
  { id: "claude-fable-5-2", label: "Fable 5.2", tagline: "Paling cerdas, untuk tugas sulit", inputPerMTok: 8, outputPerMTok: 40 },
];

export const DEFAULT_MODEL_ID = "claude-opus-5-5";

export function getModel(id: string | null | undefined): ModelInfo | undefined {
  return MODELS.find((m) => m.id === id);
}

export function modelLabel(id: string | null | undefined): string {
  return getModel(id)?.label ?? id ?? "Claude";
}

/** Kurs tetap untuk menghitung kredit. 1 kredit = Rp100 (sama dengan halaman Langganan). */
export const USD_TO_IDR = 16_000;
export const IDR_PER_CREDIT = 100;

/** Biaya kredit satu jawaban dari jumlah token sebenarnya, minimal 1 kredit. Model yang tak dikenal memakai harga Opus. */
export function creditsFor(modelId: string, inputTokens: number, outputTokens: number): number {
  const m = getModel(modelId) ?? getModel(DEFAULT_MODEL_ID)!;
  const usd = (inputTokens * m.inputPerMTok + outputTokens * m.outputPerMTok) / 1_000_000;
  return Math.max(1, Math.ceil((usd * USD_TO_IDR) / IDR_PER_CREDIT));
}

/** Ukuran jawaban "umum" untuk estimasi yang ditampilkan di UI. */
export const TYPICAL_TOKENS = { input: 1_200, output: 1_500 };

export function estimateCredits(modelId: string, tokens: { input: number; output: number } = TYPICAL_TOKENS): number {
  return creditsFor(modelId, tokens.input, tokens.output);
}
