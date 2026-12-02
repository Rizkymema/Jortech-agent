import Link from "next/link";
import { Reveal } from "@/components/ui/reveal";
import { connectors } from "@/lib/data";

export function Integration() {
  const items = connectors.slice(0, 10);
  return (
    <section className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <div className="panel panel-glow grid items-center gap-12 overflow-hidden rounded-3xl p-8 md:grid-cols-2 md:p-12">
        <Reveal>
          <div className="text-[12px] uppercase tracking-[0.08em] text-muted">Integrasi</div>
          <h2 className="heading-xl mt-4 text-white">Integrasi pintar yang digerakkan agen</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
            Sambungkan konektor siap pakai atau buatan sendiri ke aplikasi bisnis dan layanan pihak ketiga lewat MCP.
          </p>
          <Link href="/app/integrasi" className="btn-glow btn-sm mt-8">
            Lihat konektor
          </Link>
        </Reveal>
        <Reveal delay={120} className="grid grid-cols-5 gap-3">
          {items.map((c, i) => (
            <div
              key={c.id}
              title={c.name}
              className="grid aspect-square place-items-center rounded-2xl border border-white/10 bg-white/[0.04] text-[13px] font-semibold animate-float"
              style={{
                animationDelay: `${i * 0.35}s`,
                color: c.color,
                boxShadow: `inset 0 0 24px -12px ${c.color}`,
              }}
            >
              {c.short}
            </div>
          ))}
        </Reveal>
      </div>
    </section>
  );
}
