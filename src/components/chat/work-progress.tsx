"use client";

import { useEffect, useState } from "react";
import { ChevronDown, CircleCheck, CircleDashed, Loader2 } from "lucide-react";
import type { PlanStep } from "@/lib/artifacts";
import { cn } from "@/lib/utils";

export function formatDuration(ms: number) {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} dtk`;
  return `${Math.floor(s / 60)} mnt ${String(s % 60).padStart(2, "0")} dtk`;
}

/** Waktu berjalan sejak `startedAt` (diperbarui tiap detik selama aktif). */
export function useElapsed(startedAt: number | null) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (startedAt === null) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [startedAt]);
  return startedAt === null ? 0 : Math.max(0, now - startedAt);
}

function StepIcon({ status }: { status: PlanStep["status"] }) {
  if (status === "done") return <CircleCheck className="size-4 shrink-0 text-emerald-400" />;
  if (status === "active") return <Loader2 className="size-4 shrink-0 animate-spin text-sky" />;
  return <CircleDashed className="size-4 shrink-0 text-muted/70" />;
}

/**
 * Kartu rencana kerja ala Claude. Saat berjalan: langkah dengan status nyata + penghitung waktu.
 * Setelah selesai: ringkasan satu baris yang bisa dibuka lagi.
 */
export function WorkProgress({
  steps,
  elapsedMs,
  finished,
  title = "Rencana kerja",
}: {
  steps: PlanStep[];
  elapsedMs: number;
  finished: boolean;
  title?: string;
}) {
  const [open, setOpen] = useState(!finished);
  const done = steps.filter((s) => s.status === "done").length;

  if (finished && !open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mb-3 flex items-center gap-2 rounded-lg border border-white/[0.08] px-3 py-1.5 text-[12.5px] text-muted transition hover:border-white/20 hover:text-soft"
      >
        <CircleCheck className="size-3.5 text-emerald-400" />
        {title} · {steps.length} langkah · selesai dalam {formatDuration(elapsedMs)}
        <ChevronDown className="size-3.5" />
      </button>
    );
  }

  return (
    <div className="mb-3 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4" aria-live="polite">
      <div className="mb-2 flex items-center justify-between text-[12.5px] text-muted">
        <span>
          {title} · {done}/{steps.length}
        </span>
        {finished ? (
          <button onClick={() => setOpen(false)} className="hover:text-white">
            Tutup
          </button>
        ) : null}
      </div>
      <ul className="space-y-1.5">
        {steps.map((s, i) => (
          <li key={`${i}-${s.label}`} className="flex items-start gap-2.5 text-[14px]">
            <span className="mt-0.5">
              <StepIcon status={s.status} />
            </span>
            <span className={cn(s.status === "active" ? "text-white" : s.status === "done" ? "text-soft" : "text-muted")}>{s.label}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex items-center gap-1.5 text-[12px] text-muted">
        {!finished && <span className="size-1.5 animate-pulse rounded-full bg-flare" />}
        {finished ? `Selesai dalam ${formatDuration(elapsedMs)}` : formatDuration(elapsedMs)}
      </div>
    </div>
  );
}
