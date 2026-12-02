import Image from "next/image";
import { BrainCircuit, FileCheck2, ShieldCheck, ShieldHalf } from "lucide-react";
import { Reveal } from "@/components/ui/reveal";

export function Security() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <div className="grid items-center gap-14 md:grid-cols-2">
        <Reveal>
          <div className="section-label">
            <ShieldHalf className="size-4" strokeWidth={1.5} />
            Data &amp; privasi
          </div>
          <h2 className="heading-xl mt-8 text-white">Keamanan berlapis</h2>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-muted">
            Lindungi data bisnismu dengan keamanan berlapis. Dari enkripsi data sampai pemantauan perilaku, setiap
            lapisan bekerja bersama.
          </p>
          <ul className="mt-8 space-y-3">
            {[
              { icon: BrainCircuit, t: "Perlindungan cerdas" },
              { icon: ShieldCheck, t: "Deteksi ancaman real-time" },
              { icon: FileCheck2, t: "Akses per workspace & bisa dicabut" },
            ].map((r) => (
              <li key={r.t} className="chip w-full max-w-sm !py-3">
                <r.icon className="size-4" strokeWidth={1.5} /> {r.t}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={150} className="relative h-[360px] md:h-[440px]">
          <Image src="/images/keamanan.jpg" alt="" fill sizes="(min-width: 768px) 560px, 100vw" className="animate-drift object-cover mix-blend-screen" />
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,#000_85%)]" />
        </Reveal>
      </div>
    </section>
  );
}
