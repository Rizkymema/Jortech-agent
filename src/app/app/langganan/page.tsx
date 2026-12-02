"use client";

import { useState } from "react";
import { Check, Coins, Gift, Receipt, Sparkles, Wallet } from "lucide-react";
import { DemoNotice, PageContainer, PageHeader } from "@/components/app/page-header";
import { PricingCards } from "@/components/pricing-cards";
import { plans, type Plan } from "@/lib/data";
import { KEYS, NO_STRINGS, NO_TRANSACTIONS, START_CREDITS, usePersistentState, type Transaction } from "@/lib/store";
import { cn, createId, formatDate, formatRupiah } from "@/lib/utils";

type Tab = "kredit" | "paket" | "riwayat";

/** Kurs kredit versi demo: 1 kredit = Rp100. */
const RATE = 100;
const NOMINALS = [50_000, 100_000, 150_000, 200_000, 300_000, 500_000, 750_000, 1_000_000];
const BONUS: Record<number, number> = { 500_000: 10, 750_000: 12, 1_000_000: 15 };
const DEMO_VOUCHER = "COBA50";

const USAGE = [
  { label: "Chat tim AI", used: 420, color: "#ff8a1f" },
  { label: "Studio Gambar", used: 236, color: "#ff6fb5" },
  { label: "Studio Video", used: 312, color: "#3bd4ff" },
  { label: "Kampanye & Sinema", used: 192, color: "#7da4ff" },
];

export default function BillingPage() {
  const [tab, setTab] = useState<Tab>("kredit");
  const [planId, setPlanId] = usePersistentState<string>(KEYS.plan, "starter");
  const [credits, setCredits] = usePersistentState<number>(KEYS.credits, START_CREDITS);
  const [transactions, setTransactions] = usePersistentState<Transaction[]>(KEYS.transactions, NO_TRANSACTIONS);
  const [usedVouchers, setUsedVouchers] = usePersistentState<string[]>("jt:vouchers", NO_STRINGS);
  const [nominal, setNominal] = useState<number | null>(null);
  const [voucher, setVoucher] = useState("");
  const [message, setMessage] = useState<{ tone: "ok" | "info" | "error"; text: string } | null>(null);
  const plan = plans.find((p) => p.id === planId) ?? plans[0];

  const creditsFor = (rp: number) => Math.round((rp / RATE) * (1 + (BONUS[rp] ?? 0) / 100));

  function redeem() {
    const code = voucher.trim().toUpperCase();
    if (!code) return;
    if (code !== DEMO_VOUCHER) return setMessage({ tone: "error", text: "Kode voucher tidak ditemukan atau sudah kedaluwarsa." });
    if (usedVouchers.includes(code)) return setMessage({ tone: "error", text: "Voucher ini sudah pernah dipakai." });
    setCredits((c) => c + 50);
    setUsedVouchers((v) => [...v, code]);
    setTransactions((t) => [
      { id: createId("trx"), date: new Date().toISOString(), label: `Voucher ${code}`, amount: 0, credits: 50, status: "Berhasil" },
      ...t,
    ]);
    setVoucher("");
    setMessage({ tone: "ok", text: "Voucher berhasil, 50 kredit ditambahkan." });
  }

  function checkout() {
    if (!nominal) return;
    setTransactions((t) => [
      { id: createId("trx"), date: new Date().toISOString(), label: `Isi ulang ${formatRupiah(nominal)}`, amount: nominal, credits: creditsFor(nominal), status: "Menunggu" },
      ...t,
    ]);
    setMessage({
      tone: "info",
      text: "Pesanan isi ulang dicatat sebagai menunggu pembayaran. Gerbang pembayaran belum tersambung di versi ini, jadi kredit belum bertambah.",
    });
    setNominal(null);
    setTab("riwayat");
  }

  function choosePlan(p: Plan, yearly: boolean) {
    if (p.monthly == null) return setMessage({ tone: "info", text: "Tim kami akan menghubungimu untuk paket Bisnis." });
    setPlanId(p.id);
    setMessage({ tone: "ok", text: `Paket ${p.name} (${yearly ? "tahunan" : "bulanan"}) dipilih. Pembayaran sungguhan belum tersambung di versi ini.` });
  }

  return (
    <PageContainer>
      <PageHeader title="Langganan & kredit" description="Isi ulang kredit, pilih paket, dan lihat riwayat transaksimu." />

      {/* Saldo */}
      <div className="grid gap-4 md:grid-cols-3">
        <div className="panel panel-glow rounded-3xl p-6 md:col-span-2">
          <div className="flex items-center gap-2 text-[13px] text-soft">
            <Wallet className="size-4 text-amber" /> Saldo kredit
          </div>
          <div className="mt-3 flex items-end gap-2">
            <span className="text-[44px] leading-none tracking-tight text-white">{credits.toLocaleString("id-ID")}</span>
            <span className="pb-1.5 text-[14px] text-muted">kredit</span>
          </div>
          <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-white/[0.06]">
            {USAGE.map((u) => (
              <div key={u.label} style={{ width: `${(u.used / 2000) * 100}%`, background: u.color }} />
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
            {USAGE.map((u) => (
              <span key={u.label} className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: u.color }} /> {u.label} {u.used}
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-3xl border border-white/[0.08] bg-white/[0.02] p-6">
          <div className="flex items-center gap-2 text-[13px] text-soft">
            <Sparkles className="size-4 text-sky" /> Paket aktif
          </div>
          <div className="mt-3 text-[26px] text-white">{plan.name}</div>
          <ul className="mt-3 space-y-1.5">
            {plan.features.slice(0, 3).map((f) => (
              <li key={f} className="flex items-center gap-2 text-[13px] text-soft">
                <Check className="size-3.5 text-sky" /> {f}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-8 flex gap-1 rounded-xl border border-white/10 p-1 sm:w-fit">
        {(
          [
            { id: "kredit", label: "Isi kredit", icon: Coins },
            { id: "paket", label: "Paket", icon: Sparkles },
            { id: "riwayat", label: "Riwayat", icon: Receipt },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn("flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-[13.5px] sm:flex-none", tab === t.id ? "bg-white text-black" : "text-soft hover:text-white")}
          >
            <t.icon className="size-4" /> {t.label}
          </button>
        ))}
      </div>

      {message && (
        <div className="mt-5">
          {message.tone === "info" ? (
            <DemoNotice>{message.text}</DemoNotice>
          ) : (
            <div
              className={cn(
                "rounded-xl border px-4 py-3 text-[13.5px]",
                message.tone === "ok" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200" : "border-red-400/30 bg-red-400/10 text-red-200",
              )}
            >
              {message.text}
            </div>
          )}
        </div>
      )}

      <div className="mt-6">
        {tab === "kredit" && (
          <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
            <div>
              <div className="mb-3 text-[13px] text-muted">Pilih nominal · 1 kredit = {formatRupiah(RATE)}</div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {NOMINALS.map((n) => (
                  <button
                    key={n}
                    onClick={() => setNominal(n)}
                    className={cn(
                      "relative rounded-2xl border p-4 text-left transition",
                      nominal === n ? "border-white/60 bg-white/[0.08]" : "border-white/10 hover:border-white/25",
                    )}
                  >
                    {BONUS[n] && (
                      <span className="absolute right-2 top-2 rounded-md bg-amber/20 px-1.5 py-0.5 text-[10.5px] text-amber">+{BONUS[n]}%</span>
                    )}
                    <div className="text-[12px] text-muted">{formatRupiah(n)}</div>
                    <div className="mt-1 text-[20px] text-white">
                      {creditsFor(n).toLocaleString("id-ID")} <span className="text-[12px] text-muted">kredit</span>
                    </div>
                  </button>
                ))}
              </div>
              <button onClick={checkout} disabled={!nominal} className="btn-glow mt-5">
                {nominal ? `Lanjut bayar ${formatRupiah(nominal)}` : "Pilih nominal dulu"}
              </button>
            </div>
            <div className="h-fit rounded-3xl border border-white/[0.08] bg-[#05070b] p-5">
              <div className="flex items-center gap-2 text-[14px] text-white">
                <Gift className="size-4 text-amber" /> Tukar voucher
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  value={voucher}
                  onChange={(e) => setVoucher(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && redeem()}
                  placeholder="Kode voucher"
                  className="input !h-10 flex-1 uppercase"
                />
                <button onClick={redeem} disabled={!voucher.trim()} className="btn-light btn-sm !h-10">
                  Tukar
                </button>
              </div>
              <p className="mt-3 text-[12px] text-muted">Versi demo: coba kode {DEMO_VOUCHER} untuk tambahan 50 kredit.</p>
            </div>
          </div>
        )}

        {tab === "paket" && <PricingCards currentPlan={plan.id} onSelect={choosePlan} />}

        {tab === "riwayat" && (
          <div className="overflow-hidden rounded-2xl border border-white/[0.07]">
            <table className="w-full text-left text-[14px]">
              <thead className="bg-white/[0.03] text-muted">
                <tr>
                  <th className="px-4 py-3 font-normal">Transaksi</th>
                  <th className="hidden px-4 py-3 font-normal sm:table-cell">Tanggal</th>
                  <th className="px-4 py-3 font-normal">Kredit</th>
                  <th className="px-4 py-3 font-normal">Status</th>
                </tr>
              </thead>
              <tbody>
                {transactions.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-4 py-10 text-center text-muted">
                      Belum ada transaksi.
                    </td>
                  </tr>
                )}
                {transactions.map((t) => (
                  <tr key={t.id} className="border-t border-white/[0.05]">
                    <td className="px-4 py-3">
                      <div className="text-white">{t.label}</div>
                      {t.amount > 0 && <div className="text-[12px] text-muted">{formatRupiah(t.amount)}</div>}
                    </td>
                    <td className="hidden px-4 py-3 text-muted sm:table-cell">{formatDate(t.date)}</td>
                    <td className="px-4 py-3 text-soft">+{t.credits.toLocaleString("id-ID")}</td>
                    <td className="px-4 py-3">
                      <span
                        className={cn(
                          "rounded-md px-2 py-0.5 text-[12px]",
                          t.status === "Berhasil" ? "bg-emerald-400/15 text-emerald-300" : "bg-amber/15 text-amber",
                        )}
                      >
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageContainer>
  );
}
