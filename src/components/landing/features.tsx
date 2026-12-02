"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import {
  ArrowRight,
  Boxes,
  Database,
  FileText,
  Headphones,
  ImageIcon,
  Layers,
  Megaphone,
  Search,
  Send,
  Sheet,
  MessagesSquare,
  Sparkles,
  Video,
  Clapperboard,
  type LucideIcon,
} from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Reveal } from "@/components/ui/reveal";
import { cn } from "@/lib/utils";

type Tab = {
  id: string;
  label: string;
  icon: LucideIcon;
  title: string;
  text: string;
  chips: { icon: LucideIcon; label: string }[];
  cta: { label: string; href: string };
  visual: "agents" | "orb" | "data";
};

const tabs: Tab[] = [
  {
    id: "agent",
    label: "Agent",
    icon: Layers,
    title: "Agen AI untuk kerja",
    text: "Sambungkan ke sistem bisnismu, pahami data dan alur kerjanya, lalu aktifkan agen yang bekerja sendiri.",
    chips: [
      { icon: Search, label: "Riset" },
      { icon: FileText, label: "Konten" },
      { icon: Megaphone, label: "Iklan" },
      { icon: Headphones, label: "CS" },
    ],
    cta: { label: "Lihat agen", href: "/app/tim" },
    visual: "agents",
  },
  {
    id: "studio",
    label: "Studio",
    icon: Sparkles,
    title: "Studio kreatif dalam satu tempat",
    text: "Buat gambar, video, kampanye, dan scene sinematik dari prompt, lalu rangkai semuanya di AI canvas.",
    chips: [
      { icon: ImageIcon, label: "Studio Gambar" },
      { icon: Video, label: "Studio Video" },
      { icon: Megaphone, label: "Studio Kampanye" },
      { icon: Clapperboard, label: "Studio Sinema" },
    ],
    cta: { label: "Buka studio", href: "/app/studio/gambar" },
    visual: "orb",
  },
  {
    id: "data",
    label: "Data",
    icon: Database,
    title: "Sumber data bisnis",
    text: "Pilih sendiri cara menyambungkan data: AI Drive untuk file, MCP untuk tools, dan CLI untuk developer.",
    chips: [
      { icon: Boxes, label: "AI Drive" },
      { icon: Sheet, label: "Google Sheets" },
      { icon: MessagesSquare, label: "Slack" },
      { icon: Send, label: "WhatsApp" },
    ],
    cta: { label: "Mulai setup", href: "/app/integrasi" },
    visual: "data",
  },
];

export function Features() {
  const [active, setActive] = useState(tabs[0].id);
  const tab = tabs.find((t) => t.id === active) ?? tabs[0];

  return (
    <section id="fitur" className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <SectionHeader
        icon={Boxes}
        label="Fitur"
        title="AI serba bisa untuk bisnis"
        description="Sederhanakan, percepat, dan ubah cara kerja dengan satu ekosistem AI yang saling terhubung."
      />

      <Reveal className="mt-12 grid gap-6 md:grid-cols-[220px_1fr]">
        <div role="tablist" aria-label="Kategori fitur" className="flex gap-2 overflow-x-auto md:flex-col md:gap-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={t.id === active}
              onClick={() => setActive(t.id)}
              className={cn(
                "flex shrink-0 items-center gap-3 border-white/10 px-3 py-3.5 text-left text-[15px] transition md:border-b",
                t.id === active ? "text-white md:border-white/40" : "text-muted hover:text-soft",
              )}
            >
              <t.icon className="size-[18px]" strokeWidth={1.5} />
              {t.label}
            </button>
          ))}
        </div>

        <div key={tab.id} className="panel grid animate-fade-up overflow-hidden rounded-3xl md:grid-cols-2">
          <div className="flex flex-col p-7 md:p-9">
            <h3 className="heading-md text-white">{tab.title}</h3>
            <p className="mt-3 text-[15px] leading-relaxed text-muted">{tab.text}</p>
            <div className="mt-7 flex flex-wrap gap-2.5">
              {tab.chips.map((c, i) => (
                <span key={c.label} className="chip animate-fade-up" style={{ animationDelay: `${120 + i * 90}ms` }}>
                  <c.icon className="size-4" strokeWidth={1.5} />
                  {c.label}
                </span>
              ))}
            </div>
            <Link href={tab.cta.href} className="btn-ghost btn-sm mt-10 self-start md:mt-auto">
              {tab.cta.label} <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="relative min-h-[320px] overflow-hidden">
            <FeatureVisual kind={tab.visual} />
          </div>
        </div>
      </Reveal>
    </section>
  );
}

function FeatureVisual({ kind }: { kind: Tab["visual"] }) {
  if (kind === "agents") {
    const labels = ["Agen Riset", "Agen Konten", "Agen Iklan", "Agen CS"];
    return (
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_70%_80%,rgb(59_109_255/0.45),transparent_60%),radial-gradient(ellipse_at_20%_10%,rgb(255_138_31/0.3),transparent_55%)]">
        <div className="grid grid-cols-2 gap-3 p-6 pt-8">
          {labels.map((l, i) => (
            <div
              key={l}
              className="glass flex items-center gap-2 rounded-xl px-4 py-3 text-[13px] text-white"
              style={{ transform: `translateX(${i % 2 ? 24 : 0}px)` }}
            >
              <Sparkles className="size-4 text-amber" /> {l}
            </div>
          ))}
        </div>
        <div className="glass absolute inset-x-6 bottom-6 flex items-center gap-3 rounded-2xl px-4 py-3">
          <div className="size-7 rounded-full bg-[linear-gradient(135deg,#ff8a1f,#3b6dff)]" />
          <span className="text-[14px] text-white">Halo, bantu riset pasar kopi literan</span>
          <span className="ml-0.5 h-4 w-px animate-pulse bg-white" />
        </div>
      </div>
    );
  }
  if (kind === "orb") {
    return (
      <div className="absolute inset-0 grid place-items-center">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgb(255_138_31/0.18),transparent_60%)]" />
        <div className="relative aspect-square w-[70%] max-w-[320px] animate-float">
          <Image src="/images/orb.jpg" alt="" fill sizes="320px" className="icon-art object-contain" />
        </div>
        <span className="absolute text-[26px] font-medium tracking-[0.12em] text-white mix-blend-overlay">STUDIO</span>
      </div>
    );
  }
  return (
    <div className="absolute inset-0">
      <div className="absolute inset-x-0 top-8 flex justify-center gap-4">
        {["GD", "WA", "SP", "SL", "N"].map((s) => (
          <div key={s} className="grid size-11 place-items-center rounded-xl border border-white/15 bg-white/[0.06] text-[12px] font-semibold">
            {s}
          </div>
        ))}
      </div>
      <svg viewBox="0 0 400 200" className="absolute inset-x-0 top-20 w-full" preserveAspectRatio="none">
        {[60, 130, 200, 270, 340].map((x) => (
          <path key={x} d={`M${x},0 C${x},90 200,80 200,170`} fill="none" stroke="rgb(125 164 255 / 0.45)" strokeWidth="1.2" />
        ))}
      </svg>
      <div className="orb absolute bottom-[-12%] left-1/2 w-[46%] max-w-[230px] -translate-x-1/2" />
    </div>
  );
}
