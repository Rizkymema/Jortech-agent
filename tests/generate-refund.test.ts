import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeClaudeStream } from "./helpers";

// Jalur aplikasi dengan aliran Claude palsu: tidak ada request ke API sungguhan.
const streams: ReturnType<typeof fakeClaudeStream>[] = [];
const calls: { messages: { role: string; content: unknown }[] }[] = [];
vi.mock("@/lib/ai-server", async (orig) => ({
  ...(await orig<object>()),
  createClaudeStream: (_model: string, _system: string, messages: { role: string; content: unknown }[]) => {
    calls.push({ messages });
    const s = streams.shift();
    if (!s) throw new Error("tidak ada aliran palsu tersisa");
    return s;
  },
}));
vi.mock("@/lib/ai-config", async (orig) => ({ ...(await orig<object>()), hasAiCredentials: () => true }));
const afterQueue: (() => Promise<void>)[] = [];
vi.mock("next/server", () => ({ after: (fn: () => Promise<void>) => afterQueue.push(fn) }));
const ledger = vi.fn();
vi.mock("@/lib/usage", async (orig) => ({ ...(await orig<object>()), recordLedger: ledger }));
let loggedIn = true;
vi.mock("@/lib/auth-guard", () => ({
  signedIn: async () => loggedIn,
  unauthorized: () => Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 }),
}));

const { POST } = await import("@/app/api/generate/route");

async function run(...script: ReturnType<typeof fakeClaudeStream>[]) {
  streams.push(...script);
  const res = await POST(
    new Request("http://localhost/api/generate", {
      method: "POST",
      headers: { "content-type": "application/json", "x-forwarded-for": `10.0.0.${Math.floor(Math.random() * 250)}` },
      body: JSON.stringify({ persona: "agent:lingga", messages: [{ role: "user", content: "buat landing page" }] }),
    }),
  );
  const raw = await res.text();
  for (const fn of afterQueue.splice(0)) await fn();
  const [text, trailer] = raw.split("\u0000");
  const entries = (ledger.mock.calls.at(-1)?.[0] ?? []) as { kind: string; credits: number; channel: string; jobId: string; part?: number }[];
  return { res, text, trailer: trailer ? JSON.parse(trailer) : null, entries };
}

beforeEach(() => {
  ledger.mockClear();
  calls.length = 0;
  streams.length = 0;
  loggedIn = true;
});

describe("jalur aplikasi /api/generate", () => {
  it("menolak tanpa sesi login (jalur ditentukan dari kredensial)", async () => {
    loggedIn = false;
    const { res } = await run();
    expect(res.status).toBe(401);
  });

  it("jawaban normal: satu tagihan di jalur app", async () => {
    const { text, trailer, entries } = await run(fakeClaudeStream({ texts: ["Halo ", "dunia"] }));
    expect(text).toBe("Halo dunia");
    expect(entries).toHaveLength(1);
    expect(entries[0]).toMatchObject({ kind: "charge", channel: "app", part: 1 });
    expect(trailer).toMatchObject({ refunded: false, parts: 1 });
    expect(trailer.credits).toBe(entries[0].credits);
  });

  it("hasil kosong: ditagih lalu direfund otomatis (bersih 0) dan tercatat di ledger", async () => {
    const { trailer, entries } = await run(fakeClaudeStream({ texts: [], output: 16000, stop: "max_tokens" }));
    expect(entries.map((e) => e.kind)).toEqual(["charge", "refund"]);
    expect(entries[1].credits).toBe(entries[0].credits);
    expect(entries[0].jobId).toBe(entries[1].jobId);
    expect(trailer).toMatchObject({ credits: 0, refunded: true });
  });

  it("terpotong di batas token: dilanjutkan otomatis dari hasil parsial", async () => {
    const { text, trailer, entries } = await run(
      fakeClaudeStream({ texts: ["Bagian satu. "], stop: "max_tokens" }),
      fakeClaudeStream({ texts: ["Bagian dua."] }),
    );
    expect(text).toBe("Bagian satu. Bagian dua.");
    expect(calls).toHaveLength(2);
    const second = calls[1].messages;
    expect(second.at(-2)).toEqual({ role: "assistant", content: "Bagian satu. " });
    expect(String(second.at(-1)?.content)).toMatch(/Lanjutkan/);
    expect(entries.map((e) => e.part)).toEqual([1, 2]);
    expect(trailer).toMatchObject({ parts: 2, refunded: false });
  });

  it("berhenti melanjutkan setelah batas dan memberi tahu pengguna", async () => {
    const { text, entries } = await run(
      fakeClaudeStream({ texts: ["a"], stop: "max_tokens" }),
      fakeClaudeStream({ texts: ["b"], stop: "max_tokens" }),
      fakeClaudeStream({ texts: ["c"], stop: "max_tokens" }),
    );
    expect(entries).toHaveLength(3);
    expect(text).toMatch(/^abc/);
    expect(text).toMatch(/terpotong/);
  });

  it("gagal di tengah aliran sebelum ada isi: tidak ada tagihan", async () => {
    const { entries } = await run(fakeClaudeStream({ texts: ["x"], failAfter: 0 }));
    expect(entries.filter((e) => e.kind === "charge")).toHaveLength(0);
  });
});
