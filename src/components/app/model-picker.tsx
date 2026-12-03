"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Coins, Sparkles } from "lucide-react";
import { useAiInfo } from "@/lib/ai-client";
import { DEFAULT_MODEL_ID, MODELS, TYPICAL_TOKENS, estimateCredits, getModel, modelLabel } from "@/lib/models";
import { KEYS, usePersistentState } from "@/lib/store";
import { useCreditsUsed } from "@/lib/use-usage";
import { cn } from "@/lib/utils";

/** Id model yang dipakai sekarang: pilihan pengguna, atau bawaan server (ANTHROPIC_MODEL). */
export function useActiveModelId(): string {
  const [selected] = usePersistentState<string>(KEYS.model, "");
  const info = useAiInfo();
  return getModel(selected) ? selected : (info?.model ?? DEFAULT_MODEL_ID);
}

/** Pemilih model Claude untuk bilah atas, lengkap dengan perkiraan biaya dan sisa kredit. */
export function ModelPicker({ compact = false, placement = "down" }: { compact?: boolean; placement?: "down" | "up" }) {
  const [, setSelected] = usePersistentState<string>(KEYS.model, "");
  const creditsUsed = useCreditsUsed();
  const info = useAiInfo();
  const activeId = useActiveModelId();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Model Claude: ${modelLabel(activeId)}`}
        className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 text-[13px] transition hover:bg-white/[0.07]"
      >
        <Sparkles className="size-4 text-sky" />
        <span className={cn("hidden whitespace-nowrap text-white", !compact && "md:inline")}>{modelLabel(activeId)}</span>
        <ChevronDown className="size-3.5 text-muted" />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Pilih model Claude"
          className={cn(
            "absolute z-50 w-[300px] animate-fade-up rounded-xl border border-white/10 bg-[#0b0e14] p-1.5 shadow-2xl",
            // Di kotak pesan (bawah layar) dropdown membuka ke atas.
            placement === "up" ? "bottom-[calc(100%+8px)]" : "top-[calc(100%+8px)]",
            // Mode ringkas dipakai di sisi kiri: buka ke kanan supaya tidak terpotong tepi layar.
            compact ? "left-0" : "right-0",
          )}
        >
          <div className="px-2.5 pb-1 pt-1.5 text-[11px] uppercase tracking-wider text-muted">Model Claude</div>
          {MODELS.map((m) => {
            const active = m.id === activeId;
            return (
              <button
                key={m.id}
                role="option"
                aria-selected={active}
                onClick={() => {
                  setSelected(m.id);
                  setOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-white/[0.06]",
                  active ? "bg-white/[0.04]" : "",
                )}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[13.5px] text-white">{m.label}</span>
                  <span className="block truncate text-[11.5px] text-muted">{m.tagline}</span>
                </span>
                <span className="shrink-0 text-[11.5px] text-muted">≈{estimateCredits(m.id)} kredit</span>
                <Check className={cn("size-3.5 shrink-0 text-sky", active ? "opacity-100" : "opacity-0")} />
              </button>
            );
          })}

          <div className="mt-1 space-y-1.5 border-t border-white/[0.06] px-2.5 pb-1.5 pt-2.5 text-[12px] text-muted">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-soft">
                <Coins className="size-3.5 text-amber" /> {creditsUsed.toLocaleString("id-ID")} kredit terpakai bulan ini
              </span>
              <Link href="/app/langganan" onClick={() => setOpen(false)} className="text-sky hover:underline">
                Rincian
              </Link>
            </div>
            <p className="text-[11.5px] leading-snug">
              Estimasi per jawaban (±{TYPICAL_TOKENS.input.toLocaleString("id-ID")} token masuk,{" "}
              {TYPICAL_TOKENS.output.toLocaleString("id-ID")} keluar). Biaya sebenarnya tampil di tiap jawaban.
            </p>
            {info?.mode === "demo" && (
              <p className="text-[11.5px] leading-snug text-amber">Mode demo: pilihan model dipakai setelah kunci Claude terisi.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
