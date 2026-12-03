import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { blobRef } from "./blob";
import { storageReady } from "./credentials";

/**
 * Catatan pemakaian Claude di server (Vercel Blob, privat): satu berkas JSON per bulan berisi total,
 * rincian per model/sumber/agen/hari, dan aktivitas terbaru. Ditulis setelah setiap jawaban live
 * (chat, studio, alat, MCP) sehingga dashboard menampilkan angka yang sama di semua perangkat.
 *
 * Penulisan memakai ETag (ifMatch) agar dua permintaan bersamaan tidak saling menimpa.
 */

export type UsageSource = "chat" | "studio" | "alat" | "mcp";

export type UsageEvent = {
  at: string;
  source: UsageSource;
  persona: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  credits: number;
};

type Bucket = { requests: number; credits: number };

export type MonthUsage = {
  month: string;
  updatedAt: string | null;
  totals: Bucket & { inputTokens: number; outputTokens: number };
  byModel: Record<string, Bucket>;
  bySource: Record<string, Bucket>;
  byAgent: Record<string, Bucket>;
  byDay: Record<string, Bucket>;
  recent: UsageEvent[];
};

const RECENT_LIMIT = 60;
const TIME_ZONE = "Asia/Jakarta";

/** Tanggal YYYY-MM-DD menurut WIB. */
export function dayOf(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export const monthOf = (date: Date) => dayOf(date).slice(0, 7);

const pathFor = (month: string) => `jorgtech/usage/${month}.json`;

export function emptyMonth(month: string): MonthUsage {
  return {
    month,
    updatedAt: null,
    totals: { requests: 0, credits: 0, inputTokens: 0, outputTokens: 0 },
    byModel: {},
    bySource: {},
    byAgent: {},
    byDay: {},
    recent: [],
  };
}

export function sourceOf(persona: string): UsageSource {
  if (persona.startsWith("tool:")) return "alat";
  if (persona.startsWith("studio:")) return "studio";
  return "chat";
}

async function readWithEtag(month: string): Promise<{ data: MonthUsage; etag: string | null }> {
  const res = await get(blobRef(pathFor(month)), { access: "private", useCache: false });
  if (!res || !res.stream) return { data: emptyMonth(month), etag: null };
  const data = (await new Response(res.stream).json()) as MonthUsage;
  return { data: { ...emptyMonth(month), ...data }, etag: res.blob.etag ?? null };
}

export async function readUsage(month = monthOf(new Date())): Promise<MonthUsage> {
  if (!storageReady()) return emptyMonth(month);
  try {
    return (await readWithEtag(month)).data;
  } catch (error) {
    console.error("[usage] gagal membaca", error);
    return emptyMonth(month);
  }
}

const add = (map: Record<string, Bucket>, key: string, credits: number) => {
  const b = (map[key] ??= { requests: 0, credits: 0 });
  b.requests += 1;
  b.credits += credits;
};

/** Catat satu jawaban Claude. Tidak pernah melempar galat (pencatatan tidak boleh mengganggu jawaban). */
export async function recordUsage(event: Omit<UsageEvent, "at">): Promise<void> {
  if (!storageReady()) return;
  const now = new Date();
  const month = monthOf(now);
  const full: UsageEvent = { ...event, at: now.toISOString() };
  const agent = event.persona.startsWith("agent:") ? event.persona.slice(6) : null;

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const { data, etag } = await readWithEtag(month);
      data.updatedAt = full.at;
      data.totals.requests += 1;
      data.totals.credits += event.credits;
      data.totals.inputTokens += event.inputTokens;
      data.totals.outputTokens += event.outputTokens;
      add(data.byModel, event.model, event.credits);
      add(data.bySource, event.source, event.credits);
      if (agent) add(data.byAgent, agent, event.credits);
      add(data.byDay, dayOf(now), event.credits);
      data.recent = [full, ...data.recent].slice(0, RECENT_LIMIT);

      await put(pathFor(month), JSON.stringify(data), {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
        cacheControlMaxAge: 60,
        // Berkas sudah ada: tulis hanya bila belum berubah sejak dibaca. Belum ada: jangan timpa yang baru dibuat.
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
      return;
    } catch (error) {
      const conflict = error instanceof BlobPreconditionFailedError || /already exists/i.test(String((error as Error)?.message));
      if (!conflict || attempt === 4) {
        console.error("[usage] gagal mencatat", error);
        return;
      }
      await new Promise((r) => setTimeout(r, 120 * (attempt + 1) + Math.random() * 120));
    }
  }
}
