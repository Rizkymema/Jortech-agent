"use client";

import { Suspense, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Calculator, Search, Sparkles, Volume2, X } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { ToolRunner } from "@/components/app/alat-runner";
import { getTool, tools, type ToolDef } from "@/lib/data";
import { cn } from "@/lib/utils";

const CATEGORIES = ["Semua", ...Array.from(new Set(tools.map((t) => t.category)))] as const;

export default function ToolPage() {
  return (
    <Suspense>
      <ToolPageInner />
    </Suspense>
  );
}

function ToolPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("buka");
  const active = openId ? getTool(openId) : undefined;
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Semua");

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter(
      (t) => (category === "Semua" || t.category === category) && (!q || `${t.name} ${t.description}`.toLowerCase().includes(q)),
    );
  }, [query, category]);

  const open = (t: ToolDef | null) => router.replace(t ? `/app/alat?buka=${t.id}` : "/app/alat", { scroll: false });

  return (
    <PageContainer>
      <PageHeader title="Tool" description="Alat cepat untuk pekerjaan harian: konten, marketing, bisnis, dan utilitas." />

      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative md:w-80">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari tool..." className="input pl-10" />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={cn(
                "shrink-0 rounded-lg border px-3 py-1.5 text-[13px] transition",
                c === category ? "border-white bg-white text-black" : "border-white/10 text-soft hover:border-white/25",
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((t) => {
          const Icon = t.kind === "hpp" ? Calculator : t.kind === "tts" ? Volume2 : Sparkles;
          return (
            <button
              key={t.id}
              onClick={() => open(t)}
              className="group flex flex-col rounded-2xl border border-white/[0.07] bg-[#05070b] p-5 text-left transition hover:-translate-y-0.5 hover:border-white/15"
            >
              <div className="flex items-center justify-between">
                <div className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/[0.04]">
                  <Icon className="size-[18px] text-soft" strokeWidth={1.6} />
                </div>
                <span className="text-[12px] text-muted">{t.category}</span>
              </div>
              <div className="mt-4 text-[16px] text-white">{t.name}</div>
              <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{t.description}</p>
              <span className="mt-auto flex items-center gap-1 pt-4 text-[13px] text-sky">
                Buka <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
              </span>
            </button>
          );
        })}
      </div>

      {active && (
        <div className="fixed inset-0 z-[95] flex justify-end bg-black/60 backdrop-blur-sm" onClick={() => open(null)}>
          <div
            role="dialog"
            aria-label={active.name}
            className="flex h-full w-full max-w-xl animate-fade-up flex-col border-l border-white/10 bg-[#07090d]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-6 py-4">
              <div>
                <div className="text-[17px] text-white">{active.name}</div>
                <div className="text-[13px] text-muted">{active.description}</div>
              </div>
              <button onClick={() => open(null)} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-white/5" aria-label="Tutup">
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto p-6">
              <ToolRunner key={active.id} tool={active} />
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  );
}
