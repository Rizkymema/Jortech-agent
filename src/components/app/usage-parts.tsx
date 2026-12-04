"use client";

import { Bot, MessagesSquare, Plug, Sparkles, Wrench } from "lucide-react";
import { getAgent, getTool } from "@/lib/data";
import { modelLabel } from "@/lib/models";
import type { UsageEvent, UsageSource } from "@/lib/usage";
import { cn } from "@/lib/utils";

export const CREDIT_RUPIAH = 100;

export const SOURCE_META: Record<UsageSource, { label: string; color: string; icon: typeof Bot }> = {
  chat: { label: "Chat tim AI", color: "#ff8a1f", icon: MessagesSquare },
  studio: { label: "Studio", color: "#ff6fb5", icon: Sparkles },
  alat: { label: "Alat", color: "#3bd4ff", icon: Wrench },
  mcp: { label: "MCP (Claude/Gemini)", color: "#7da4ff", icon: Plug },
};

const STUDIO_NAMES: Record<string, string> = { marketing: "Studio Kampanye", cinema: "Studio Sinema" };

/** Nama yang mudah dibaca untuk persona: agen, alat, atau studio. */
export function personaLabel(persona: string): string {
  const [kind, id] = persona.split(":");
  if (kind === "agent") return getAgent(id)?.name ?? id;
  if (kind === "tool") return getTool(id)?.name ?? id;
  if (kind === "studio") return STUDIO_NAMES[id] ?? `Studio ${id}`;
  return persona;
}

export function timeAgo(iso: string, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "baru saja";
  if (s < 3600) return `${Math.floor(s / 60)} mnt lalu`;
  if (s < 86400) return `${Math.floor(s / 3600)} jam lalu`;
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}

/** Daftar aktivitas Claude terbaru (dari catatan server). */
export function RecentActivity({ events, limit = 8, empty }: { events: UsageEvent[]; limit?: number; empty: React.ReactNode }) {
  if (!events.length) return <>{empty}</>;
  return (
    <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07]">
      {events.slice(0, limit).map((e, i) => {
        const meta = SOURCE_META[e.source] ?? SOURCE_META.chat;
        return (
          <li key={`${e.at}-${i}`} className="flex items-center gap-3 px-4 py-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl" style={{ background: `${meta.color}22`, color: meta.color }}>
              <meta.icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] text-white">{personaLabel(e.persona)}</div>
              <div className="truncate text-[12px] text-muted">
                {e.kind === "refund" ? `Refund (${e.note ?? "dikembalikan"})` : meta.label}
                {e.channel === "mcp" ? " · jalur MCP" : ""} · {modelLabel(e.model)} · {timeAgo(e.at)}
              </div>
            </div>
            <span className={cn("shrink-0 text-[13px] tabular-nums", e.kind === "refund" ? "text-emerald-300" : "text-soft")}>
              {e.kind === "refund" ? "−" : ""}
              {e.credits.toLocaleString("id-ID")} kr
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** Batang horizontal sederhana untuk rincian (sumber, model, agen). */
export function BreakdownBars({ rows, total }: { rows: { label: string; value: number; color?: string; sub?: string }[]; total: number }) {
  if (!rows.length) return <p className="text-[13px] text-muted">Belum ada data.</p>;
  return (
    <ul className="space-y-3">
      {rows.map((r) => {
        const pct = total > 0 ? Math.max(2, Math.round((r.value / total) * 100)) : 0;
        return (
          <li key={r.label}>
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <span className="truncate text-soft">{r.label}</span>
              <span className="shrink-0 tabular-nums text-muted">
                {r.value.toLocaleString("id-ID")} kr{r.sub ? ` · ${r.sub}` : ""}
              </span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
              <div className={cn("h-full rounded-full", !r.color && "bg-gradient-to-r from-flare to-azure")} style={{ width: `${pct}%`, background: r.color }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Pesan bila penyimpanan server (Vercel Blob) belum terhubung. */
export function StorageNotice() {
  return (
    <div className="rounded-2xl border border-amber/30 bg-amber/10 p-4 text-[13.5px] leading-relaxed text-amber">
      <p className="text-white">Pencatatan pemakaian belum aktif.</p>
      <p className="mt-1 text-soft">
        Hubungkan penyimpanan sekali saja: di Vercel buka project → <b>Storage</b> → <b>Create</b> → <b>Blob</b>, hubungkan ke
        project ini, lalu deploy ulang. Setelah itu setiap jawaban Claude tercatat di sini secara langsung.
      </p>
    </div>
  );
}
