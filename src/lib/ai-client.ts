"use client";

import { useEffect, useState } from "react";
import { readCredits, readSelectedModel, spendCredits } from "./store";

/** Info biaya satu jawaban yang dikirim server di akhir aliran. */
export type AiUsage = { model: string; inputTokens: number; outputTokens: number; credits: number };

export type ChatMessage = {
  role: "user" | "assistant";
  content: string;
  /** Model dan biaya kredit (jawaban live), serta lama pengerjaan. */
  meta?: { model?: string; credits?: number; durationMs?: number };
};

export type AiMode = "live" | "demo";
export type AiInfo = { mode: AiMode; model: string | null };

let infoPromise: Promise<AiInfo | null> | null = null;

/** Status AI dari server ("live" bila kunci Claude terisi). Hasilnya di-cache selama halaman terbuka. */
function loadAiInfo(): Promise<AiInfo | null> {
  infoPromise ??= fetch("/api/status", { cache: "no-store" })
    .then((res) => (res.ok ? (res.json() as Promise<{ mode?: string; model?: string | null }>) : null))
    .then((data): AiInfo | null =>
      data?.mode === "live" || data?.mode === "demo" ? { mode: data.mode, model: data.model ?? null } : null,
    )
    .catch(() => {
      infoPromise = null;
      return null;
    });
  return infoPromise;
}

/** Mode AI dan model bawaan server; null selama belum diketahui. */
export function useAiInfo(): AiInfo | null {
  const [info, setInfo] = useState<AiInfo | null>(null);
  useEffect(() => {
    let alive = true;
    void loadAiInfo().then((i) => {
      if (alive) setInfo(i);
    });
    return () => {
      alive = false;
    };
  }, []);
  return info;
}

/** Mode AI saat ini; null selama belum diketahui. */
export function useAiStatus(): AiMode | null {
  return useAiInfo()?.mode ?? null;
}

/** Penanda awal penutup aliran (pemakaian token). NUL tidak mungkin muncul di teks jawaban. */
const TRAILER = "\u0000";

function parseUsage(raw: string): AiUsage | null {
  try {
    const data = JSON.parse(raw) as Partial<AiUsage>;
    if (typeof data.model === "string" && typeof data.credits === "number") {
      return {
        model: data.model,
        inputTokens: Number(data.inputTokens) || 0,
        outputTokens: Number(data.outputTokens) || 0,
        credits: data.credits,
      };
    }
  } catch {
    // penutup rusak atau terputus: abaikan, jawaban tetap tampil
  }
  return null;
}

/**
 * Memanggil /api/generate dan mengalirkan teks balasan.
 * onText dipanggil dengan teks kumulatif setiap ada potongan baru.
 * Memakai model pilihan pengguna, dan memotong saldo kredit setelah jawaban live selesai.
 */
export async function streamGenerate({
  persona,
  messages,
  onText,
  signal,
}: {
  persona: string;
  messages: ChatMessage[];
  onText: (fullText: string) => void;
  signal?: AbortSignal;
}): Promise<{ text: string; mode: AiMode; usage: AiUsage | null }> {
  // Kredit habis: tahan permintaan live sebelum memakai kuota Claude. Mode demo gratis.
  const info = await loadAiInfo();
  if (info?.mode === "live" && readCredits() <= 0) {
    throw new Error("Kredit habis. Isi ulang di halaman Langganan untuk melanjutkan.");
  }

  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      persona,
      model: readSelectedModel() || undefined,
      messages: messages.map(({ role, content }) => ({ role, content })),
    }),
    signal,
  });

  if (!res.ok || !res.body) {
    let message = `Permintaan gagal (${res.status}).`;
    try {
      const data = (await res.json()) as { error?: string };
      if (data.error) message = data.error;
    } catch {
      // abaikan
    }
    throw new Error(message);
  }

  const mode: AiMode = res.headers.get("X-AI-Mode") === "live" ? "live" : "demo";
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let raw = "";
  let shown = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      raw += decoder.decode(value, { stream: true });
      const cut = raw.indexOf(TRAILER);
      const visible = cut >= 0 ? raw.slice(0, cut) : raw;
      if (visible !== shown) {
        shown = visible;
        onText(shown);
      }
    }
  } catch (err) {
    if ((err as Error).name !== "AbortError") throw err;
  }
  raw += decoder.decode();

  const cut = raw.indexOf(TRAILER);
  const text = cut >= 0 ? raw.slice(0, cut) : raw;
  const usage = cut >= 0 ? parseUsage(raw.slice(cut + 1)) : null;
  if (mode === "live" && usage) spendCredits(usage.credits);
  return { text, mode, usage };
}
