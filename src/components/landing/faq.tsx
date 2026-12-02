"use client";

import { useState } from "react";
import { Info, Plus } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Reveal } from "@/components/ui/reveal";
import { faqs } from "@/lib/data";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const half = Math.ceil(faqs.length / 2);
  const columns = [faqs.slice(0, half), faqs.slice(half)];

  return (
    <section id="faq" className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <SectionHeader
        icon={Info}
        label="FAQ"
        title={`Penasaran dengan ${site.name}?`}
        description="Jawaban untuk pertanyaan yang paling sering ditanyakan."
      />
      <Reveal className="mt-12 grid gap-4 md:grid-cols-2">
        {columns.map((col, c) => (
          <div key={c} className="space-y-4">
            {col.map((f, j) => {
              const i = c * half + j;
              const isOpen = open === i;
              return (
                <div key={f.q} className="panel rounded-2xl">
                  <button
                    onClick={() => setOpen(isOpen ? null : i)}
                    aria-expanded={isOpen}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4.5 text-left text-[15px] text-white"
                  >
                    {f.q}
                    <Plus className={cn("size-4 shrink-0 text-soft transition-transform duration-300", isOpen && "rotate-45")} />
                  </button>
                  <div
                    className={cn(
                      "grid transition-[grid-template-rows] duration-300",
                      isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
                    )}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-5 text-[14.5px] leading-relaxed text-muted">{f.a}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </Reveal>
    </section>
  );
}
