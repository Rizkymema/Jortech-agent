import Anthropic from "@anthropic-ai/sdk";
import { demoReply, getSystemPrompt } from "@/lib/personas";

const MODEL = "claude-opus-5-5";
const MAX_MESSAGES = 40;
const MAX_CHARS = 12_000;

type IncomingMessage = { role: "user" | "assistant"; content: string };

function hasCredentials() {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

/** Validasi riwayat chat: peran bergantian, diakhiri pesan user, panjang dibatasi. */
function sanitize(raw: unknown): Anthropic.MessageParam[] | null {
  if (!Array.isArray(raw)) return null;
  const msgs: Anthropic.MessageParam[] = [];
  for (const m of raw.slice(-MAX_MESSAGES) as IncomingMessage[]) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string") return null;
    const content = m.content.slice(0, MAX_CHARS).trim();
    if (!content) continue;
    const last = msgs[msgs.length - 1];
    if (last && last.role === m.role) {
      last.content = `${last.content as string}\n\n${content}`;
    } else {
      msgs.push({ role: m.role, content });
    }
  }
  while (msgs.length && msgs[0].role !== "user") msgs.shift();
  if (!msgs.length || msgs[msgs.length - 1].role !== "user") return null;
  return msgs;
}

export async function POST(request: Request) {
  let body: { persona?: unknown; messages?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body permintaan tidak valid." }, { status: 400 });
  }

  const persona = typeof body.persona === "string" ? body.persona : "";
  const system = getSystemPrompt(persona);
  if (!system) return Response.json({ error: "Persona tidak dikenal." }, { status: 404 });

  const messages = sanitize(body.messages);
  if (!messages) return Response.json({ error: "Riwayat pesan tidak valid." }, { status: 400 });

  const encoder = new TextEncoder();
  const lastUser = messages[messages.length - 1].content as string;

  // Tanpa kredensial: alirkan jawaban demo supaya UI tetap bisa dicoba.
  if (!hasCredentials()) {
    const text = demoReply(persona, lastUser);
    const stream = new ReadableStream<Uint8Array>({
      async start(controller) {
        const parts = text.match(/\S+\s*/g) ?? [text];
        for (const part of parts) {
          if (request.signal.aborted) break;
          controller.enqueue(encoder.encode(part));
          await new Promise((r) => setTimeout(r, 12));
        }
        controller.close();
      },
    });
    return new Response(stream, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-AI-Mode": "demo" },
    });
  }

  const client = new Anthropic();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        const claude = client.beta.messages.stream(
          {
            model: MODEL,
            max_tokens: 64000,
            betas: ["server-side-fallback-2026-07-01"],
            fallbacks: "default",
            output_config: { effort: "medium" },
            system,
            messages,
          },
          { signal: request.signal },
        );

        for await (const event of claude) {
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }

        const final = await claude.finalMessage();
        if (final.stop_reason === "refusal") {
          controller.enqueue(encoder.encode("\n\n_Permintaan ini tidak bisa diproses. Coba ubah pertanyaannya._"));
        } else if (final.stop_reason === "max_tokens") {
          controller.enqueue(encoder.encode("\n\n_Jawaban terpotong karena terlalu panjang. Minta lanjutannya._"));
        }
      } catch (error) {
        if (request.signal.aborted) {
          // pengguna menekan tombol berhenti
        } else if (error instanceof Anthropic.AuthenticationError) {
          controller.enqueue(encoder.encode("\n\n**Kunci API tidak valid.** Periksa `ANTHROPIC_API_KEY` di `.env.local`."));
        } else if (error instanceof Anthropic.RateLimitError) {
          controller.enqueue(encoder.encode("\n\n**Batas permintaan tercapai.** Tunggu sebentar lalu coba lagi."));
        } else if (error instanceof Anthropic.APIError) {
          controller.enqueue(encoder.encode(`\n\n**Layanan AI sedang bermasalah** (kode ${error.status ?? "?"}). Coba lagi nanti.`));
        } else {
          console.error("[api/generate]", error);
          controller.enqueue(encoder.encode("\n\n**Koneksi ke layanan AI gagal.** Coba lagi."));
        }
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store", "X-AI-Mode": "live" },
  });
}
