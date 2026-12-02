"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ListChecks, PenLine, Rocket, Settings2 } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Reveal } from "@/components/ui/reveal";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { LogoMark } from "@/components/ui/logo";
import { agents } from "@/lib/data";
import { cn } from "@/lib/utils";

const steps = [
  {
    title: "Satu akun, banyak cara masuk",
    text: "Daftar dengan Google atau email. Tidak perlu kartu kredit untuk mencoba.",
    points: ["Masuk instan dengan Google", "Buat kredensial sendiri yang aman", "Undang tim ke workspace"],
  },
  {
    title: "Pilih agen AI yang kamu butuhkan",
    text: "Dari banyak agen AI siap pakai, pilih yang paling cocok dengan tugasmu.",
    points: ["Agen sesuai tugas spesifik", "Akses agen AI siap pakai", "Bisa ganti kapan saja"],
  },
  {
    title: "Beri prompt atau aktifkan mode otomatis",
    text: "Arahkan alur kerja secara manual, atau biarkan agen menyelesaikan tugas dari awal sampai akhir.",
    points: ["Beri prompt dan atur alur kerja", "Biarkan agen bekerja end-to-end", "Pindah manual ⇄ otomatis"],
  },
];

const DURATION = 6000;

export function Steps() {
  const [active, setActive] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setActive((a) => (a + 1) % steps.length), DURATION);
    return () => window.clearTimeout(t);
  }, [active]);

  const step = steps[active];

  return (
    <section className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <SectionHeader
        icon={ListChecks}
        label="Cara pakai"
        title="3 langkah untuk mulai"
        description="Dari daftar sampai hasil terukur, semudah tiga langkah."
      />

      <Reveal className="mt-12">
        <div className="grid grid-cols-3 gap-4">
          {steps.map((s, i) => (
            <button key={i} onClick={() => setActive(i)} className="text-left" aria-label={`Langkah ${i + 1}: ${s.title}`}>
              <div className={cn("text-[14px] transition", i === active ? "text-white" : "text-muted")}>0{i + 1}.</div>
              <div className="mt-3 h-px w-full overflow-hidden bg-white/10">
                <div
                  key={`${i}-${active}`}
                  className={cn("h-full bg-gradient-to-r from-flare to-azure", i === active ? "w-full" : i < active ? "w-full opacity-40" : "w-0")}
                  style={i === active ? { animation: `grow ${DURATION}ms linear both` } : undefined}
                />
              </div>
            </button>
          ))}
        </div>

        <div key={active} className="panel panel-glow mt-10 grid animate-fade-up items-center gap-10 rounded-3xl p-7 md:grid-cols-2 md:p-12">
          <div>
            <h3 className="heading-md max-w-md text-white">{step.title}</h3>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">{step.text}</p>
            <ul className="mt-7 space-y-3">
              {step.points.map((p, i) => (
                <li key={p} className="chip w-fit animate-fade-up !py-2.5" style={{ animationDelay: `${160 + i * 110}ms` }}>
                  <Check className="size-4 text-sky" /> {p}
                </li>
              ))}
            </ul>
          </div>
          <StepVisual index={active} />
        </div>
      </Reveal>
    </section>
  );
}

function StepVisual({ index }: { index: number }) {
  if (index === 0) {
    return (
      <div className="relative mx-auto w-full max-w-sm">
        <div className="mx-auto grid size-32 place-items-center rounded-full orb">
          <LogoMark className="size-12" />
        </div>
        <div className="mt-8 space-y-3">
          <div className="input flex items-center text-soft">kamu@bisnis.id</div>
          <div className="input flex items-center text-muted">Kata sandi</div>
          <Link href="/daftar" className="btn-light w-full">
            Buat akun
          </Link>
        </div>
      </div>
    );
  }
  if (index === 1) {
    return (
      <div className="relative grid grid-cols-2 gap-3">
        {agents.slice(0, 6).map((a, i) => (
          <div
            key={a.id}
            className={cn("glass flex items-center gap-3 rounded-2xl p-3", i === 1 && "ring-1 ring-sky/60")}
          >
            <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="sm" />
            <div className="min-w-0">
              <div className="truncate text-[13px] text-white">{a.name}</div>
              <div className="truncate text-[11px] text-muted">{a.role}</div>
            </div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="glass mx-auto w-full max-w-sm rounded-2xl p-5">
      <div className="text-[14px] text-white">Prompt Agent</div>
      <div className="text-[12px] text-muted">Pratinjau & jalankan</div>
      <div className="mt-4 space-y-3">
        {[
          { icon: PenLine, t: "Detail", d: "Tujuan dan konteks tugas" },
          { icon: Settings2, t: "Konfigurasi", d: "Variabel, nada, dan batasan", active: true },
          { icon: Rocket, t: "Jalankan agen", d: "Manual atau otomatis terjadwal" },
        ].map((r) => (
          <div
            key={r.t}
            className={cn(
              "flex items-center gap-3 rounded-xl border px-4 py-3",
              r.active ? "border-white/50 bg-white/[0.08] shadow-[0_0_30px_-10px_#7da4ff]" : "border-white/10",
            )}
          >
            <r.icon className="size-4 text-soft" />
            <div>
              <div className="text-[13.5px] text-white">{r.t}</div>
              <div className="text-[11.5px] text-muted">{r.d}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
