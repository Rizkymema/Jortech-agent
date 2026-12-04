import { describe, expect, it } from "vitest";
import { applyEntries, emptyMonth, type UsageEvent } from "@/lib/usage";

const base = { source: "chat" as const, persona: "agent:lingga", model: "claude-opus-5-5", inputTokens: 100, outputTokens: 50 };
const at = "2026-12-04T03:00:00.000Z";

describe("ledger bulanan", () => {
  it("tagihan + refund job yang sama = bersih 0, tercatat sebagai refund", () => {
    const entries: UsageEvent[] = [
      { ...base, at, kind: "charge", channel: "app", tool: "generate", credits: 53, jobId: "job_1", part: 1 },
      { ...base, at, kind: "refund", channel: "app", tool: "generate", credits: 53, jobId: "job_1", note: "hasil kosong" },
    ];
    const m = applyEntries(emptyMonth("2026-12"), entries);
    expect(m.totals.credits).toBe(0);
    expect(m.totals.requests).toBe(0);
    expect(m.totals.refunds).toBe(1);
    expect(m.totals.refundedCredits).toBe(53);
    expect(m.entries).toHaveLength(2);
    expect(m.byChannel.app.credits).toBe(0);
  });

  it("jawaban yang dilanjutkan dihitung satu permintaan, kreditnya dijumlah", () => {
    const m = applyEntries(emptyMonth("2026-12"), [
      { ...base, at, kind: "charge", channel: "app", credits: 10, jobId: "job_2", part: 1 },
      { ...base, at, kind: "charge", channel: "app", credits: 7, jobId: "job_2", part: 2 },
    ]);
    expect(m.totals.requests).toBe(1);
    expect(m.totals.credits).toBe(17);
  });

  it("memisahkan jalur app dan mcp", () => {
    const m = applyEntries(emptyMonth("2026-12"), [
      { ...base, at, kind: "charge", channel: "app", credits: 5, jobId: "a" },
      { ...base, at, kind: "charge", channel: "mcp", tool: "jorgtech_render", credits: 20, jobId: "b" },
    ]);
    expect(m.byChannel.app).toEqual({ requests: 1, credits: 5 });
    expect(m.byChannel.mcp).toEqual({ requests: 1, credits: 20 });
  });
});
