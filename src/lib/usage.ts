import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
import { blobRef } from "./blob";
import { storageReady } from "./credentials";

/**
 * Ledger kredit Jorgtech di server (Vercel Blob, privat): satu berkas JSON per bulan berisi SEMUA entri
 * (tagihan dan refund) plus ringkasan per jalur, sumber, model, agen, dan hari.
 *
 * - Setiap entri mencatat channel ("app" | "mcp"), tool, jumlah kredit, dan job_id.
 * - Jalur aplikasi: satu job bisa punya beberapa tagihan (jawaban panjang dilanjutkan otomatis).
 *   Hasil kosong/gagal mendapat entri "refund" yang membatalkan tagihannya.
 * - Jalur MCP: 0 kredit; hanya tool berbayar berkonfirmasi (render/generate, fase berikutnya) yang boleh menagih.
 *
 * Penulisan memakai ETag (ifMatch) agar dua permintaan bersamaan tidak saling menimpa.
 * Berkas lama (tanpa entries/kind/channel) tetap terbaca: entri lama dianggap tagihan jalur aplikasi.
 */

export type UsageSource = "chat" | "studio" | "alat" | "mcp";
export type LedgerKind = "charge" | "refund";
export type LedgerChannel = "app" | "mcp";

export type UsageEvent = {
  at: string;
  kind?: LedgerKind;
  channel?: LedgerChannel;
  /** Fitur/tool penyebab biaya, mis. "generate" atau "jorgtech_render". */
  tool?: string;
  source: UsageSource;
  persona: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  /** Selalu positif; arti tambah/kurang ditentukan `kind`. */
  credits: number;
  jobId?: string;
  /** Bagian ke-n dari job yang sama (jawaban yang dilanjutkan). */
  part?: number;
  note?: string;
};

type Bucket = { requests: number; credits: number };

export type MonthUsage = {
  month: string;
  updatedAt: string | null;
  totals: Bucket & { inputTokens: number; outputTokens: number; refunds: number; refundedCredits: number };
  byChannel: Record<string, Bucket>;
  byModel: Record<string, Bucket>;
  bySource: Record<string, Bucket>;
  byAgent: Record<string, Bucket>;
  byDay: Record<string, Bucket>;
  /** Ledger lengkap bulan ini. */
  entries: UsageEvent[];
  /** Entri terbaru untuk tampilan cepat. */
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
    totals: { requests: 0, credits: 0, inputTokens: 0, outputTokens: 0, refunds: 0, refundedCredits: 0 },
    byChannel: {},
    byModel: {},
    bySource: {},
    byAgent: {},
    byDay: {},
    entries: [],
    recent: [],
  };
}

/** Lengkapi berkas lama dengan kolom baru. */
function normalize(data: Partial<MonthUsage>, month: string): MonthUsage {
  const base = emptyMonth(month);
  return {
    ...base,
    ...data,
    totals: { ...base.totals, ...(data.totals ?? {}) },
    byChannel: data.byChannel ?? (data.totals?.requests ? { app: { requests: data.totals.requests, credits: data.totals.credits } } : {}),
    entries: data.entries ?? data.recent ?? [],
    recent: data.recent ?? [],
  };
}

export function sourceOf(persona: string): UsageSource {
  if (persona.startsWith("tool:")) return "alat";
  if (persona.startsWith("studio:")) return "studio";
  return "chat";
}

const bump = (map: Record<string, Bucket>, key: string, credits: number, requests: number) => {
  const b = (map[key] ??= { requests: 0, credits: 0 });
  b.requests += requests;
  b.credits += credits;
};

/**
 * Terapkan entri ledger ke ringkasan bulan (fungsi murni, dipakai juga di tes).
 * Tagihan menambah kredit; refund menguranginya. Jumlah "requests" dihitung per job (bagian pertama),
 * dan dikurangi lagi bila job itu direfund.
 */
export function applyEntries(data: MonthUsage, entries: UsageEvent[]): MonthUsage {
  for (const e of entries) {
    const refund = e.kind === "refund";
    const sign = refund ? -1 : 1;
    const credits = sign * e.credits;
    const requests = refund ? -1 : (e.part ?? 1) <= 1 ? 1 : 0;
    const agent = e.persona.startsWith("agent:") ? e.persona.slice(6) : null;
    const day = dayOf(new Date(e.at));

    data.updatedAt = e.at;
    data.totals.credits += credits;
    data.totals.requests += requests;
    if (!refund) {
      data.totals.inputTokens += e.inputTokens;
      data.totals.outputTokens += e.outputTokens;
    } else {
      data.totals.refunds += 1;
      data.totals.refundedCredits += e.credits;
    }
    bump(data.byChannel, e.channel ?? "app", credits, requests);
    bump(data.byModel, e.model, credits, requests);
    bump(data.bySource, e.source, credits, requests);
    if (agent) bump(data.byAgent, agent, credits, requests);
    bump(data.byDay, day, credits, requests);
    data.entries.push(e);
  }
  data.recent = [...entries].reverse().concat(data.recent).slice(0, RECENT_LIMIT);
  return data;
}

async function readWithEtag(month: string): Promise<{ data: MonthUsage; etag: string | null }> {
  const res = await get(blobRef(pathFor(month)), { access: "private", useCache: false });
  if (!res || !res.stream) return { data: emptyMonth(month), etag: null };
  const data = (await new Response(res.stream).json()) as Partial<MonthUsage>;
  return { data: normalize(data, month), etag: res.blob.etag ?? null };
}

export async function readUsage(month = monthOf(new Date())): Promise<MonthUsage> {
  if (!storageReady()) return emptyMonth(month);
  try {
    return (await readWithEtag(month)).data;
  } catch (error) {
    console.error("[ledger] gagal membaca", error);
    return emptyMonth(month);
  }
}

/** Catat satu atau beberapa entri ledger sekaligus. Tidak pernah melempar galat (pencatatan tidak boleh mengganggu jawaban). */
export async function recordLedger(input: Omit<UsageEvent, "at">[] | Omit<UsageEvent, "at">): Promise<void> {
  const list = Array.isArray(input) ? input : [input];
  if (!list.length || !storageReady()) return;
  const now = new Date();
  const month = monthOf(now);
  const entries: UsageEvent[] = list.map((e, i) => ({ kind: "charge", channel: "app", ...e, at: new Date(now.getTime() + i).toISOString() }));

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const { data, etag } = await readWithEtag(month);
      applyEntries(data, entries);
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
        console.error("[ledger] gagal mencatat", error);
        return;
      }
      await new Promise((r) => setTimeout(r, 120 * (attempt + 1) + Math.random() * 120));
    }
  }
}

/** Nama lama (satu entri tagihan jalur aplikasi). */
export const recordUsage = (event: Omit<UsageEvent, "at">) => recordLedger(event);
