"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { agents, type AgentCategory } from "@/lib/data";
import { cn } from "@/lib/utils";

const categories: ("Semua" | AgentCategory)[] = ["Semua", ...Array.from(new Set(agents.map((a) => a.category)))];
const newcomers = agents.filter((a) => a.isNew);

export default function TeamPage() {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]>("Semua");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return agents.filter(
      (a) =>
        (category === "Semua" || a.category === category) &&
        (!q || `${a.name} ${a.role} ${a.description} ${a.skills.join(" ")}`.toLowerCase().includes(q)),
    );
  }, [query, category]);

  const browsing = query.trim() !== "" || category !== "Semua";

  return (
    <PageContainer>
      <PageHeader
        title="Tim AI"
        description="Setiap anggota tim punya peran, keahlian, dan gaya kerja sendiri. Pilih yang paling cocok dengan tugasmu."
        actions={
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari nama atau keahlian..." className="input pl-10" />
          </div>
        }
      />

      <div className="grid gap-8 lg:grid-cols-[200px_1fr]">
        <nav aria-label="Kategori" className="flex gap-1 overflow-x-auto lg:sticky lg:top-6 lg:h-fit lg:flex-col">
          {categories.map((c) => {
            const count = c === "Semua" ? agents.length : agents.filter((a) => a.category === c).length;
            return (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  "flex shrink-0 items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-[14px] transition",
                  c === category ? "bg-white/[0.08] text-white" : "text-muted hover:bg-white/[0.04] hover:text-soft",
                )}
              >
                {c}
                <span className="text-[12px] text-muted">{count}</span>
              </button>
            );
          })}
        </nav>

        <div>
          {!browsing && (
            <section className="mb-10">
              <div className="mb-4 text-[13px] uppercase tracking-[0.08em] text-muted">Baru bergabung</div>
              <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
                {newcomers.map((a) => (
                  <Link
                    key={a.id}
                    href={`/app/tim/${a.id}`}
                    className="group relative overflow-hidden rounded-3xl border border-white/[0.08] bg-[#05070b]"
                  >
                    <div className="relative aspect-[4/5]">
                      {a.avatar && (
                        <Image src={a.avatar} alt={`Potret ${a.name}`} fill sizes="(min-width: 1280px) 260px, 45vw" className="object-cover transition duration-700 group-hover:scale-105" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <div className="text-[18px] text-white">{a.name}</div>
                      <div className="text-[12.5px] text-soft">{a.role}</div>
                      <div className="mt-3 flex items-center gap-1 text-[12.5px] text-sky">
                        Mulai <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          )}

          <div className="mb-4 text-[13px] uppercase tracking-[0.08em] text-muted">
            {browsing ? `${filtered.length} anggota ditemukan` : "Semua anggota"}
          </div>
          <div className="divide-y divide-white/[0.06] overflow-hidden rounded-3xl border border-white/[0.07] bg-[#05070b]">
            {filtered.map((a) => (
              <Link key={a.id} href={`/app/tim/${a.id}`} className="group flex items-center gap-4 p-4 transition hover:bg-white/[0.03] md:p-5">
                <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="lg" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="text-[16px] text-white">{a.name}</span>
                    <span className="text-[13px] text-soft">{a.role}</span>
                    {a.isNew && <span className="rounded-md bg-azure/20 px-1.5 py-0.5 text-[10.5px] text-sky">Baru</span>}
                  </div>
                  <p className="mt-1 line-clamp-1 text-[13.5px] text-muted">{a.description}</p>
                  <div className="mt-2 hidden flex-wrap gap-1.5 md:flex">
                    {a.skills.map((s) => (
                      <span key={s} className="rounded-md border border-white/[0.08] px-2 py-0.5 text-[11.5px] text-soft">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
                <span className="hidden text-[12px] text-muted sm:block">{a.category}</span>
                <ArrowRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-white" />
              </Link>
            ))}
            {filtered.length === 0 && <div className="py-16 text-center text-muted">Tidak ada anggota yang cocok.</div>}
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
