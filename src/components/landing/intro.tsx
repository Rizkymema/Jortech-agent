import Image from "next/image";
import { Reveal } from "@/components/ui/reveal";
import { ScrollWords } from "@/components/ui/scroll-words";
import { agents } from "@/lib/data";

const STATEMENT =
  "Kami bantu bisnis tumbuh lebih cepat dengan tim agen AI, studio kreatif, dan konektor ke semua tools kerja. Efisien, otomatis, dan siap kerja 24 jam.";

export function Intro() {
  return (
    <section id="solusi" className="relative mx-auto max-w-[1200px] px-5 py-24 md:px-8 md:py-36">
      <div className="grid items-center gap-14 md:grid-cols-[1.4fr_1fr]">
        <ScrollWords text={STATEMENT} dimFrom={7} className="heading-xl text-white" />
        <Reveal delay={150} className="relative mx-auto w-full max-w-[420px]">
          <div className="relative aspect-square animate-float">
            <Image src="/images/orb.jpg" alt="" fill sizes="420px" className="icon-art object-contain" />
          </div>
          <div className="absolute left-1/2 top-1/2 h-[42%] w-[150%] -translate-x-1/2 -translate-y-1/2 -rotate-[18deg] rounded-[50%] border border-white/20" />
          {/* titik cahaya yang mengorbit di sepanjang cincin; memudar saat melewati belakang bola */}
          <div aria-hidden className="orbit-plane">
            <div className="orbit-spin">
              <span className="orbit-dot" />
            </div>
          </div>
          <div className="absolute inset-0 grid place-items-center">
            <div className="glass rounded-xl px-4 py-2 text-sm text-white/90">{Math.floor(agents.length / 10) * 10}+ agen AI siap kerja</div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
