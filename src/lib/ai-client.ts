"use client";

export type ChatMessage = { role: "user" | "assistant"; content: string };

/**
 * Memanggil /api/generate dan mengalirkan teks balasan.
 * onText dipanggil dengan teks kumulatif setiap ada potongan baru.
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
}): Promise<{ text: string; mode: "live" | "demo" }> {
  const res = await fetch("/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ persona, messages }),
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

  const mode = res.headers.get("X-AI-Mode") === "live" ? "live" : "demo";
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let text = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      text += decoder.decode(value, { stream: true });
      onText(text);
    }
  } catch (err) {
    if ((err as Error).name !== "AbortError") throw err;
  }
  text += decoder.decode();
  return { text, mode };
}
