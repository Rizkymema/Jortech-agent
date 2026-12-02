"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Quote } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Reveal } from "@/components/ui/reveal";
import { testimonials } from "@/lib/data";

export function Testimonials() {
  const [index, setIndex] = useState(0);
  const t = testimonials[index];
  const go = (d: number) => setIndex((i) => (i + d + testimonials.length) % testimonials.length);

  return (
    <section className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <SectionHeader
        icon={Quote}
        label="Testimoni"
        title="Dipercaya pemilik bisnis"
        description="Cerita dari tim yang sudah bekerja bersama agen AI."
      />

      <Reveal className="mt-12">
        <div key={index} className="panel panel-glow grid animate-fade-up gap-8 rounded-3xl p-5 md:grid-cols-[300px_1fr] md:p-6">
          <div className="relative aspect-[4/5] overflow-hidden rounded-2xl md:aspect-auto md:min-h-[300px]">
            <Image src={t.image} alt={`Ilustrasi ${t.name}`} fill sizes="300px" className="animate-drift object-cover" />
          </div>
          <div className="flex flex-col justify-between py-2 md:pr-6">
            <p className="text-[20px] leading-relaxed text-white md:text-[24px]">{t.quote}</p>
            <div className="mt-8 border-t border-white/10 pt-5">
              <div className="text-[16px] text-white">{t.name}</div>
              <div className="text-[14px] text-muted">{t.role}</div>
            </div>
          </div>
        </div>
        <div className="mt-6 flex items-center justify-center gap-3">
          <button onClick={() => go(-1)} className="grid size-10 place-items-center rounded-full border border-white/20 hover:bg-white/10" aria-label="Sebelumnya">
            <ChevronLeft className="size-4" />
          </button>
          <span className="w-14 text-center text-[13px] text-muted">
            {index + 1} / {testimonials.length}
          </span>
          <button onClick={() => go(1)} className="grid size-10 place-items-center rounded-full border border-white/20 hover:bg-white/10" aria-label="Berikutnya">
            <ChevronRight className="size-4" />
          </button>
        </div>
      </Reveal>
    </section>
  );
}
