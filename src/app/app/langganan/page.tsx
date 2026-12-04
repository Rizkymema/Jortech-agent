"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, ArrowDownToLine, ArrowUpFromLine, Coins, RefreshCw, Wallet } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { BreakdownBars, CREDIT_RUPIAH, RecentActivity, SOURCE_META, StorageNotice, personaLabel, timeAgo } from "@/components/app/usage-parts";
import { modelLabel } from "@/lib/models";
import { refreshUsage, useUsage } from "@/lib/use-usage";
import type { MonthUsage, UsageSource } from "@/lib/usage";
import { cn, formatRupiah } from "@/lib/utils";

/** Bulan berjalan menurut WIB (YYYY-MM). */
function currentMonth() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);
}

function lastMonths(n: number) {
  const [y, m] = currentMonth().split("-").map(Number);
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - i, 1));
    return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
  });
}

const monthName = (month: string) =>
  new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));

export default function UsagePage() {
  const live = useUsage();
  const months = useMemo(() => lastMonths(6), []);
  const [month, setMonth] = useState(months[0]);
  const [other, setOther] = useState<MonthUsage | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const isCurrent = month === months[0];

  useEffect(() => {
    if (isCurrent) return;
    let alive = true;
    fetch(`/api/usage?bulan=${month}`, { cache: "no-store" })
      .then((r) => r.json() as Promise<{ usage: MonthUsage }>)
      .then((d) => alive && setOther(d.usage))
      .catch(() => alive && setOther(null));
    return () => {
      alive = false;
    };
  }, [month, isCurrent]);

  const usage = isCurrent ? live.usage : other;
  const total = usage?.totals.credits ?? 0;

  const days = useMemo(() => {
    if (!usage) return [];
    const [y, m] = month.split("-").map(Number);
    const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return Array.from({ length: count }, (_, i) => {
      const key = `${month}-${String(i + 1).padStart(2, "0")}`;
      return { day: i + 1, credits: usage.byDay[key]?.credits ?? 0, requests: usage.byDay[key]?.requests ?? 0 };
    });
  }, [usage, month]);
  const maxDay = Math.max(1, ...days.map((d) => d.credits));

  const bySource = Object.entries(usage?.bySource ?? {})
    .sort((a, b) => b[1].credits - a[1].credits)
    .map(([k, v]) => ({ label: SOURCE_META[k as UsageSource]?.label ?? k, value: v.credits, color: SOURCE_META[k as UsageSource]?.color, sub: `${v.requests}×` }));
  const byModel = Object.entries(usage?.byModel ?? {})
    .sort((a, b) => b[1].credits - a[1].credits)
    .map(([k, v]) => ({ label: modelLabel(k), value: v.credits, sub: `${v.requests}×` }));
  const byAgent = Object.entries(usage?.byAgent ?? {})
    .sort((a, b) => b[1].credits - a[1].credits)
    .slice(0, 8)
    .map(([k, v]) => ({ label: personaLabel(`agent:${k}`), value: v.credits, sub: `${v.requests}×` }));

  return (
    <PageContainer>
      <PageHeader
        eyebrow="Akun"
        title="Pemakaian Claude"
        description="Angka asli dari setiap jawaban Claude: chat, studio, alat, dan MCP. 1 kredit = Rp100."
        actions={
          <div className="flex items-center gap-2">
            <select
              value={month}
              onChange={(e) => setMonth(e.target.value)}
              className="h-9 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[13px] text-soft"
              aria-label="Bulan"
            >
              {months.map((m) => (
                <option key={m} value={m} className="bg-black">
                  {monthName(m)}
                </option>
              ))}
            </select>
            <button
              onClick={() => {
                setRefreshing(true);
                void refreshUsage(true).finally(() => setRefreshing(false));
              }}
              className="btn-ghost btn-sm"
              disabled={!isCurrent}
            >
              <RefreshCw className={cn("size-4", refreshing && "animate-spin")} /> Muat ulang
            </button>
          </div>
        }
      />

      {live.status === "ready" && !live.enabled && (
        <div className="mt-6">
          <StorageNotice />
        </div>
      )}
      {live.status === "error" && !live.usage && (
        <div className="mt-6 rounded-2xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-[14px] text-red-200">Gagal memuat pemakaian. Coba muat ulang.</div>
      )}

      <section className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Coins} label="Kredit terpakai" value={total.toLocaleString("id-ID")} />
        <StatCard icon={Wallet} label="Perkiraan biaya" value={formatRupiah(total * CREDIT_RUPIAH)} />
        <StatCard
          icon={Activity}
          label={`Jawaban Claude${usage?.totals.refunds ? ` · ${usage.totals.refunds} direfund (${usage.totals.refundedCredits} kr)` : ""}`}
          value={(usage?.totals.requests ?? 0).toLocaleString("id-ID")}
        />
        <StatCard
          icon={ArrowDownToLine}
          label="Token masuk / keluar"
          value={`${compact(usage?.totals.inputTokens ?? 0)} / ${compact(usage?.totals.outputTokens ?? 0)}`}
          extra={<ArrowUpFromLine className="size-3.5" />}
        />
      </section>

      <section className="panel mt-5 rounded-3xl p-6">
        <div className="mb-4 flex items-center justify-between text-[13px]">
          <h2 className="text-[16px] text-white">Per hari · {monthName(month)}</h2>
          <span className="text-muted">{usage?.updatedAt ? `Terakhir ${timeAgo(usage.updatedAt)}` : "Belum ada pemakaian"}</span>
        </div>
        <div className="flex h-40 items-end gap-[3px]">
          {days.map((d) => (
            <div key={d.day} className="group relative flex h-full flex-1 flex-col justify-end" title={`${d.day} ${monthName(month)}: ${d.credits} kredit, ${d.requests} jawaban`}>
              <div
                className={cn("w-full rounded-t-sm", d.credits ? "bg-gradient-to-t from-flare to-azure" : "bg-white/[0.06]")}
                style={{ height: d.credits ? `${Math.max(4, (d.credits / maxDay) * 100)}%` : "3px" }}
              />
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between text-[11px] text-muted">
          <span>1</span>
          <span>{days.length}</span>
        </div>
      </section>

      <section className="panel mt-5 rounded-3xl p-6">
        <h2 className="mb-1 text-[16px] text-white">Per jalur</h2>
        <p className="mb-4 text-[13px] text-muted">
          Aplikasi = dipakai langsung di Jorgtech (server menjalankan AI). MCP = dipakai dari Claude/AI lain (0 kredit, kecuali render/generate berbayar yang
          dikonfirmasi).
        </p>
        <BreakdownBars
          rows={(["app", "mcp"] as const).map((c) => ({
            label: c === "app" ? "Aplikasi Jorgtech" : "MCP (Claude/AI lain)",
            value: usage?.byChannel?.[c]?.credits ?? 0,
            sub: `${usage?.byChannel?.[c]?.requests ?? 0}×`,
            color: c === "app" ? "#ff8a1f" : "#7da4ff",
          }))}
          total={Math.max(total, 1)}
        />
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-3">
        <div className="panel rounded-3xl p-6">
          <h2 className="mb-4 text-[16px] text-white">Per sumber</h2>
          <BreakdownBars rows={bySource} total={total} />
        </div>
        <div className="panel rounded-3xl p-6">
          <h2 className="mb-4 text-[16px] text-white">Per model</h2>
          <BreakdownBars rows={byModel} total={total} />
        </div>
        <div className="panel rounded-3xl p-6">
          <h2 className="mb-4 text-[16px] text-white">Agen paling sering dipakai</h2>
          <BreakdownBars rows={byAgent} total={total} />
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-4 text-[18px] text-white">Aktivitas terbaru</h2>
        <RecentActivity
          events={usage?.recent ?? []}
          limit={30}
          empty={<p className="rounded-2xl border border-dashed border-white/15 p-6 text-center text-[14px] text-muted">Belum ada jawaban Claude di bulan ini.</p>}
        />
      </section>
    </PageContainer>
  );
}

function compact(n: number) {
  return new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 }).format(n);
}

function StatCard({ icon: Icon, label, value, extra }: { icon: typeof Coins; label: string; value: string; extra?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
      <span className="flex items-center gap-1 text-muted">
        <Icon className="size-3.5" />
        {extra}
      </span>
      <div className="mt-3 truncate text-[24px] leading-none tabular-nums text-white">{value}</div>
      <div className="mt-1.5 text-[12px] text-muted">{label}</div>
    </div>
  );
}
