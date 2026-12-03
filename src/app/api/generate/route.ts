import Anthropic from "@anthropic-ai/sdk";
import { after } from "next/server";
import { demoReply, getSystemPrompt } from "@/lib/personas";
import { hasAiCredentials, rateLimitPerMinute, resolveModel } from "@/lib/ai-config";
import { claudeParams, describeError } from "@/lib/ai-server";
import { creditsFor, getModel } from "@/lib/models";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { recordUsage, sourceOf, type UsageEvent } from "@/lib/usage";

/** Streaming butuh waktu; batas ini dibaca hosting (mis. Vercel) sebagai durasi maksimum fungsi. */
export const maxDuration = 300;

const MAX_MESSAGES = 40;
const MAX_CHARS = 12_000;

const TEXT_HEADERS = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };

type IncomingMessage = { role: "user" | "assistant"; content: string };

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
  let body: { persona?: unknown; messages?: unknown; model?: unknown };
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

  const model = resolveModel(body.model);
  if (!model) return Response.json({ error: "Model tidak tersedia. Pilih model dari daftar." }, { status: 400 });

  const encoder = new TextEncoder();
  const lastUser = messages[messages.length - 1].content as string;

  // Tanpa kredensial: alirkan jawaban demo supaya UI tetap bisa dicoba.
  if (!hasAiCredentials()) {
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
    return new Response(stream, { headers: { ...TEXT_HEADERS, "X-AI-Mode": "demo" } });
  }

  // Mode live: batasi laju per IP supaya kunci tidak terkuras oleh satu pengunjung.
  const limited = rateLimit(`ai:${clientIp(request)}`, rateLimitPerMinute());
  if (!limited.ok) {
    return Response.json(
      { error: `Terlalu banyak permintaan. Coba lagi dalam ${limited.retryAfter} detik.` },
      { status: 429, headers: { "Retry-After": String(limited.retryAfter) } },
    );
  }

  const client = new Anthropic();
  const claude = client.beta.messages.stream(claudeParams(model, system, messages), { signal: request.signal });

  // Tunggu event pertama sebelum membalas: kunci salah, saldo habis, atau model keliru muncul di sini
  // sebagai status HTTP yang benar (UI menampilkannya sebagai pesan galat), bukan sebagai teks balasan agen.
  const iterator = claude[Symbol.asyncIterator]();
  let first: Awaited<ReturnType<typeof iterator.next>>;
  try {
    first = await iterator.next();
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const { status, message } = describeError(error, model);
    return Response.json({ error: message }, { status });
  }

  // Pemakaian dicatat di server setelah balasan selesai terkirim (tidak memperlambat jawaban).
  let usageDone: (u: Omit<UsageEvent, "at"> | null) => void = () => {};
  const usagePromise = new Promise<Omit<UsageEvent, "at"> | null>((resolve) => (usageDone = resolve));
  after(async () => {
    const usage = await usagePromise;
    if (usage) await recordUsage(usage);
  });

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const push = (text: string) => {
        try {
          controller.enqueue(encoder.encode(text));
        } catch {
          // klien sudah menutup koneksi
        }
      };
      const emit = (result: typeof first) => {
        if (result.done) return;
        const event = result.value;
        if (event.type === "content_block_delta" && event.delta.type === "text_delta") push(event.delta.text);
      };

      try {
        emit(first);
        while (true) {
          const next = await iterator.next();
          if (next.done) break;
          emit(next);
        }

        const final = await claude.finalMessage();
        if (final.stop_reason === "refusal") {
          push("\n\n_Permintaan ini tidak bisa diproses. Coba ubah pertanyaannya._");
        } else if (final.stop_reason === "max_tokens") {
          push("\n\n_Jawaban terpotong karena terlalu panjang. Minta lanjutannya._");
        }

        // Penutup aliran: pemakaian token + biaya kredit. Dipisah dari teks dengan karakter NUL
        // (tidak mungkin muncul di teks jawaban); ai-client memotongnya sebelum ditampilkan.
        // Bila fallback sisi-server memakai model lain, harga mengikuti model yang benar-benar menjawab.
        const usage = final.usage;
        const inputTokens = usage.input_tokens + (usage.cache_creation_input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0);
        const answeredBy = getModel(final.model) ? final.model : model;
        const credits = creditsFor(answeredBy, inputTokens, usage.output_tokens);
        usageDone({ source: sourceOf(persona), persona, model: answeredBy, inputTokens, outputTokens: usage.output_tokens, credits });
        push(
          `\u0000${JSON.stringify({
            model: answeredBy,
            inputTokens,
            outputTokens: usage.output_tokens,
            credits,
          })}`,
        );
      } catch (error) {
        // Galat di tengah aliran: status HTTP sudah terkirim, jadi sampaikan sebagai teks.
        if (!request.signal.aborted) push(`\n\n**${describeError(error, model).message}**`);
      } finally {
        usageDone(null); // tanpa efek bila pemakaian sudah dicatat di atas
        try {
          controller.close();
        } catch {
          // sudah tertutup
        }
      }
    },
  });

  return new Response(stream, { headers: { ...TEXT_HEADERS, "X-AI-Mode": "live" } });
}
