import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { creativeStudios } from "@/lib/data";

export default function StudioHubPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Studio"
        description="Semua alat kreatif di satu tempat. Mulai dari gambar dan video, lanjut ke kampanye, storyboard, atau rangkai semuanya di Papan Ide."
      />

      <div className="space-y-4">
        {creativeStudios.map((s, i) => (
          <Link
            key={s.id}
            href={s.href}
            className="group grid overflow-hidden rounded-3xl border border-white/[0.08] bg-[#05070b] transition hover:border-white/20 md:grid-cols-[1.1fr_1fr]"
          >
            <div className={`relative aspect-[16/9] overflow-hidden md:aspect-auto md:min-h-[230px] ${i % 2 ? "md:order-2" : ""}`}>
              <Image
                src={s.image}
                alt=""
                fill
                sizes="(min-width: 768px) 600px, 100vw"
                className="object-cover transition duration-700 group-hover:scale-[1.04]"
              />
            </div>
            <div className="flex flex-col justify-center gap-3 p-6 md:p-10">
              <div className="flex items-center gap-2 text-[12px] uppercase tracking-[0.08em] text-muted">
                <span className="tabular-nums">0{i + 1}</span>
                <span className="h-px w-8 bg-white/20" />
                {s.badge && <span className="rounded-md bg-azure/20 px-1.5 py-0.5 normal-case tracking-normal text-sky">{s.badge}</span>}
              </div>
              <h3 className="flex items-center gap-2.5 text-[24px] font-normal tracking-[-0.01em] text-white md:text-[28px]">
                <s.icon className="size-6" strokeWidth={1.5} />
                {s.name}
              </h3>
              <p className="max-w-md text-[15px] leading-relaxed text-muted">{s.description}</p>
              <span className="mt-2 flex items-center gap-1.5 text-[14px] text-sky">
                Buka studio <ArrowUpRight className="size-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </PageContainer>
  );
}
