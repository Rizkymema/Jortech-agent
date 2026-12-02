import Image from "next/image";
import Link from "next/link";
import { Award } from "lucide-react";
import { SectionHeader } from "@/components/ui/section-header";
import { Reveal } from "@/components/ui/reveal";
import { site } from "@/lib/site";

export function Exceptionalities() {
  return (
    <section className="mx-auto max-w-[1200px] px-5 py-24 md:px-8">
      <SectionHeader
        icon={Award}
        label="Keunggulan"
        title={`Apa yang membuat ${site.name} beda`}
        description="Lebih cepat, lebih dalam, dan lebih mudah diatur dibanding tools AI biasa."
      />

      <div className="mt-12 grid gap-5 md:grid-cols-2">
        <Reveal>
          <BentoCard image="/images/bento/cepat.jpg" title="Cepat" text="Dari ide ke hasil dalam hitungan menit dengan agen AI yang sudah siap kerja." />
        </Reveal>
        <Reveal delay={100}>
          <BentoCard
            image="/images/bento/mendalam.jpg"
            title="Kemampuan mendalam"
            text="Setiap agen punya peran, keahlian, dan gaya kerja sendiri yang menyesuaikan alur bisnismu."
          />
        </Reveal>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-3">
        <Reveal>
          <BentoCard image="/images/bento/kendali.jpg" title="Kendali" text="Atur kreativitas, nada bahasa, dan batas kerja tiap agen sesuai kebutuhan." />
        </Reveal>
        <Reveal delay={100}>
          <BentoCard image="/images/bento/fleksibel.jpg" title="Fleksibel" text="Sambungkan ke tools apa pun yang kamu pakai, dari marketplace sampai spreadsheet." />
        </Reveal>
        <Reveal delay={200}>
          <div className="panel panel-glow flex h-full min-h-[380px] flex-col justify-between rounded-3xl p-7">
            <div>
              <h3 className="heading-md text-white">Siap untuk mulai?</h3>
              <p className="mt-3 text-[15px] leading-relaxed text-muted">Ayo wujudkan. Agen AI-mu sudah siap kapan pun kamu siap.</p>
            </div>
            <div className="space-y-3">
              <Link href="/daftar" className="btn-glow w-full">
                Mulai Sekarang
              </Link>
              <a href="#faq" className="block text-center text-[14px] text-soft hover:text-white">
                Punya pertanyaan? <span className="text-sky">Hubungi kami</span>
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function BentoCard({ image, title, text }: { image: string; title: string; text: string }) {
  return (
    <div className="group relative h-full min-h-[380px] overflow-hidden rounded-3xl border border-white/[0.08] bg-[#05070b]">
      <Image
        src={image}
        alt=""
        fill
        sizes="(min-width: 768px) 600px, 100vw"
        className="animate-drift object-cover transition duration-700 group-hover:scale-[1.06]"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
      <div className="absolute inset-x-4 bottom-4">
        <div className="glass rounded-2xl p-5">
          <h3 className="text-[20px] font-normal text-white">{title}</h3>
          <p className="mt-1.5 text-[14.5px] leading-relaxed text-muted">{text}</p>
        </div>
      </div>
    </div>
  );
}
