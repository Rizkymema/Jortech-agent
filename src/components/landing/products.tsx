"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, Check, Grid2x2 } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Reveal } from "@/components/ui/reveal";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { agents, creativeStudios } from "@/lib/data";
import { cn } from "@/lib/utils";

const panes = [
  {
    id: "agent",
    label: "Tim AI",
    title: "Otomasi proses kerja",
    text: "Rangkai agen AI menjadi alur kerja yang meningkatkan efisiensi, akurasi, dan kecepatan tim.",
    points: ["Otomasi tugas — kurangi kerja manual", "Rangkai workflow — produktivitas naik", "Tetap terkendali — hasil bisa dicek"],
    href: "/app/tim",
  },
  {
    id: "image",
    label: "Studio Gambar",
    title: "Visual siap pakai",
    text: "Foto produk, poster, dan aset iklan dari satu prompt dengan berbagai model gambar.",
    points: ["Banyak rasio — feed, story, banner", "Gaya konsisten — sesuai brand", "Unduh resolusi penuh"],
    href: "/app/studio/gambar",
  },
  {
    id: "marketing",
    label: "Studio Kampanye",
    title: "Kampanye dari satu prompt",
    text: "Ceritakan produkmu, dapatkan ide besar, target audiens, hook, copy iklan, dan kalender konten.",
    points: ["Ide besar & positioning", "Hook dan copy iklan", "Kalender konten 7 hari"],
    href: "/app/studio/kampanye",
  },
];

export function Products() {
  const [active, setActive] = useState(panes[0].id);
  const pane = panes.find((p) => p.id === active) ?? panes[0];

  return (
    <section className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <SectionHeader
        icon={Grid2x2}
        label="Produk"
        title="Banyak studio, satu workspace"
        description="Menjangkau kebutuhan utama bisnis: operasional, kreatif, sampai pemasaran."
      />

      <Reveal className="mt-12">
        <div className="mx-auto flex w-fit gap-1 rounded-2xl border border-white/10 bg-white/[0.03] p-1.5">
          {panes.map((p) => (
            <button
              key={p.id}
              onClick={() => setActive(p.id)}
              className={cn(
                "rounded-xl px-4 py-2 text-[14px] transition",
                p.id === active ? "bg-white text-black" : "text-soft hover:text-white",
              )}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div key={pane.id} className="panel panel-glow mt-8 grid animate-fade-up gap-8 rounded-3xl p-6 md:grid-cols-[1fr_1.15fr] md:p-10">
          <div className="flex flex-col">
            <h3 className="heading-md text-white">{pane.title}</h3>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-muted">{pane.text}</p>
            <ul className="mt-7 space-y-3">
              {pane.points.map((pt, i) => (
                <li key={pt} className="chip w-fit animate-fade-up !py-2.5" style={{ animationDelay: `${120 + i * 100}ms` }}>
                  <Check className="size-4 text-sky" /> {pt}
                </li>
              ))}
            </ul>
            <Link href={pane.href} className="btn-glow btn-sm mt-9 self-start">
              Coba sekarang <ArrowRight className="size-4" />
            </Link>
          </div>
          <ProductMock id={pane.id} />
        </div>
      </Reveal>

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {creativeStudios.slice(0, 4).map((s, i) => (
          <Reveal key={s.id} delay={i * 80}>
            <Link href={s.href} className="group block">
              <div
                className="grid size-14 place-items-center rounded-2xl border border-white/15 bg-white/[0.04]"
                style={{ boxShadow: `0 0 30px -6px ${s.colors[0]}, inset 0 0 18px -6px ${s.colors[1]}` }}
              >
                <s.icon className="size-6" strokeWidth={1.5} />
              </div>
              <h4 className="mt-5 text-[19px] text-white">{s.name}</h4>
              <p className="mt-1.5 text-[14.5px] text-muted group-hover:text-soft">{s.description}</p>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function ProductMock({ id }: { id: string }) {
  if (id === "image") {
    return (
      <div className="grid grid-cols-2 gap-3">
        {creativeStudios.slice(0, 4).map((s) => (
          <div key={s.id} className="overflow-hidden rounded-2xl border border-white/10">
            <div className="relative aspect-[4/3]">
              <Image src={s.image} alt="" fill sizes="280px" className="object-cover" />
            </div>
            <div className="truncate bg-black/60 px-3 py-2 text-[12px] text-soft">{s.name}</div>
          </div>
        ))}
      </div>
    );
  }
  if (id === "marketing") {
    return (
      <div className="rounded-2xl border border-white/10 bg-black/40 p-5 text-[13.5px]">
        <div className="text-muted">Prompt</div>
        <div className="mt-1 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-white">
          Kampanye launching sambal botol, target ibu muda, budget 3 juta
        </div>
        <div className="mt-5 space-y-3">
          {[
            ["Ide besar", "“Pedasnya pas, dapur tetap waras”"],
            ["Audiens", "Ibu muda 25–34, suka masak praktis"],
            ["Hook #1", "Masak 10 menit, rasa kayak warung langganan"],
            ["Kanal", "Reels 60% · TikTok 30% · WA blast 10%"],
          ].map(([k, v]) => (
            <div key={k} className="flex gap-4 border-b border-white/[0.06] pb-3 last:border-0">
              <span className="w-24 shrink-0 text-muted">{k}</span>
              <span className="text-soft">{v}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return (
    <div className="rounded-2xl border border-white/10 bg-black/40">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-5 py-3 text-[13px]">
        <span>Pilih agen AI</span>
        <span className="text-muted">Sesuai kebutuhanmu</span>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 lg:grid-cols-3">
        {agents.slice(0, 6).map((a) => (
          <div key={a.id} className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3">
            <div className="flex items-center gap-2">
              <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="sm" />
              <div className="min-w-0">
                <div className="truncate text-[13px] text-white">{a.name}</div>
                <div className="truncate text-[11px] text-muted">{a.role}</div>
              </div>
            </div>
            <p className="mt-2 line-clamp-2 text-[11.5px] leading-snug text-muted">{a.description}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
