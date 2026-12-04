import type Anthropic from "@anthropic-ai/sdk";
import { after } from "next/server";
import { demoReply, getSystemPrompt } from "@/lib/personas";
import { hasAiCredentials, rateLimitPerMinute, resolveModel } from "@/lib/ai-config";
import { createClaudeStream, describeError } from "@/lib/ai-server";
import { signedIn, unauthorized } from "@/lib/auth-guard";
import { runWithChannel } from "@/lib/channel";
import { creditsFor, getModel } from "@/lib/models";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { recordLedger, sourceOf, type UsageEvent } from "@/lib/usage";

/** Streaming butuh waktu; batas ini dibaca hosting (mis. Vercel) sebagai durasi maksimum fungsi. */
export const maxDuration = 300;

const MAX_MESSAGES = 40;
const MAX_CHARS = 12_000;
/** Jawaban yang terpotong di batas token dilanjutkan otomatis maksimal sekian kali. */
const MAX_CONTINUATIONS = 2;
const CONTINUE_PROMPT = "Lanjutkan tepat dari titik terakhir jawabanmu. Jangan mengulang bagian sebelumnya dan jangan memberi pengantar.";

const TEXT_HEADERS = { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" };

type IncomingMessage = { role: "user" | "assistant"; content: string };
type LedgerInput = Omit<UsageEvent, "at">;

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

const newJobId = () => `job_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/**
 * Jalur APLIKASI: server menjalankan model AI dan memotong kredit Jorgtech.
 * Jalur ditentukan oleh kredensial: route ini hanya menerima sesi login aplikasi (cookie), bukan kredensial MCP.
 */
export async function POST(request: Request) {
  if (!(await signedIn())) return unauthorized();
  return runWithChannel("app", () => handle(request));
}

async function handle(request: Request): Promise<Response> {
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

  // Tanpa kredensial: alirkan jawaban demo supaya UI tetap bisa dicoba (gratis, tanpa ledger).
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

  const open = (convo: Anthropic.MessageParam[]) => {
    const claude = createClaudeStream(model, system, convo, request.signal);
    return { claude, iterator: claude[Symbol.asyncIterator]() };
  };

  // Tunggu event pertama sebelum membalas: kunci salah, saldo habis, atau model keliru muncul di sini
  // sebagai status HTTP yang benar (tidak ada tagihan), bukan sebagai teks balasan agen.
  let current = open(messages);
  let first: Awaited<ReturnType<typeof current.iterator.next>>;
  try {
    first = await current.iterator.next();
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    const { status, message } = describeError(error, model);
    return Response.json({ error: message }, { status });
  }

  // Ledger ditulis setelah balasan selesai terkirim (tidak memperlambat jawaban).
  const jobId = newJobId();
  let ledgerDone: (entries: LedgerInput[]) => void = () => {};
  const ledgerPromise = new Promise<LedgerInput[]>((resolve) => (ledgerDone = resolve));
  after(async () => {
    const entries = await ledgerPromise;
    if (entries.length) await recordLedger(entries);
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

      let full = "";
      let failed = false;
      const charges: LedgerInput[] = [];
      let answeredBy = model;
      let inputTokens = 0;
      let outputTokens = 0;

      const drain = async (next: typeof first) => {
        let step = next;
        while (!step.done) {
          const event = step.value;
          if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
            full += event.delta.text;
            push(event.delta.text);
          }
          step = await current.iterator.next();
        }
      };

      try {
        let step = first;
        for (let part = 1; ; part++) {
          await drain(step);
          const final = await current.claude.finalMessage();

          // Tagih bagian yang selesai. Bila fallback memakai model lain, harga mengikuti model yang menjawab.
          const u = final.usage;
          const inTok = u.input_tokens + (u.cache_creation_input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0);
          answeredBy = getModel(final.model) ? final.model : model;
          inputTokens += inTok;
          outputTokens += u.output_tokens;
          charges.push({
            kind: "charge",
            channel: "app",
            tool: "generate",
            source: sourceOf(persona),
            persona,
            model: answeredBy,
            inputTokens: inTok,
            outputTokens: u.output_tokens,
            credits: creditsFor(answeredBy, inTok, u.output_tokens),
            jobId,
            part,
          });

          if (final.stop_reason === "refusal") {
            push("\n\n_Permintaan ini tidak bisa diproses. Coba ubah pertanyaannya._");
            break;
          }
          if (final.stop_reason !== "max_tokens") break;
          if (part > MAX_CONTINUATIONS || !full.trim() || request.signal.aborted) {
            push("\n\n_Jawaban sangat panjang dan terpotong. Minta lanjutannya._");
            break;
          }
          // Terpotong di batas token: lanjutkan otomatis dari hasil parsial.
          current = open([...messages, { role: "assistant", content: full }, { role: "user", content: CONTINUE_PROMPT }]);
          step = await current.iterator.next();
        }
      } catch (error) {
        // Galat di tengah aliran: status HTTP sudah terkirim, jadi sampaikan sebagai teks.
        failed = true;
        if (!request.signal.aborted) push(`\n\n**${describeError(error, model).message}**`);
      }

      // Hasil kosong (atau gagal tanpa isi) = refund otomatis seluruh tagihan job ini.
      const charged = charges.reduce((s, c) => s + c.credits, 0);
      const refunded = charged > 0 && !full.trim();
      const entries: LedgerInput[] = [...charges];
      if (refunded) {
        entries.push({
          kind: "refund",
          channel: "app",
          tool: "generate",
          source: sourceOf(persona),
          persona,
          model: answeredBy,
          inputTokens: 0,
          outputTokens: 0,
          credits: charged,
          jobId,
          note: failed ? "gagal tanpa isi" : "hasil kosong",
        });
      }
      ledgerDone(entries);

      // Penutup aliran: pemakaian token + biaya kredit bersih. Dipisah dari teks dengan karakter NUL
      // (tidak mungkin muncul di teks jawaban); ai-client memotongnya sebelum ditampilkan.
      if (charges.length) {
        push(
          `\u0000${JSON.stringify({
            model: answeredBy,
            inputTokens,
            outputTokens,
            credits: refunded ? 0 : charged,
            refunded,
            parts: charges.length,
            jobId,
          })}`,
        );
      }
      try {
        controller.close();
      } catch {
        // sudah tertutup
      }
    },
  });

  return new Response(stream, { headers: { ...TEXT_HEADERS, "X-AI-Mode": "live" } });
}
