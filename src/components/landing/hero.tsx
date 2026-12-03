import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { KineticText } from "@/components/ui/kinetic-text";
import { ParallaxStage, ScrollTilt } from "@/components/ui/parallax";
import { DashboardPreview } from "./dashboard-preview";
import { HeroBackdrop } from "./hero-backdrop";
import { HeroIconRow, HeroIcons } from "./hero-icons";

/** Kedalaman lapisan: dx/dy = geser per pointer, sc = geser per scroll (px). */
const depth = (dx: number, dy: number, sc = 0) => ({ "--dx": dx, "--dy": dy, "--sc": sc }) as CSSProperties;

export function Hero() {
  return (
    <ParallaxStage className="relative overflow-hidden pt-[76px]">
      <div className="absolute inset-x-0 top-0 h-[980px]">
        {/* Latar hero dibuat di Google Flow. Tiap lapisan bergeser berbeda, seperti kamera di depan diorama. */}
        <div className="px absolute -inset-x-[4%] top-0 h-[780px] md:h-[840px]" style={depth(-16, -10, 70)}>
          <div className="hero-kenburns absolute inset-0">
            <Image src="/images/hero.jpg" alt="" fill priority sizes="100vw" className="object-cover object-bottom" />
          </div>
          <div className="absolute inset-x-0 bottom-0 h-48 bg-gradient-to-b from-transparent to-black" />
        </div>
        <div className="px absolute inset-0 mix-blend-screen" style={depth(11, 7, 36)}>
          <HeroBackdrop />
        </div>
        <div className="spot" />
      </div>

      <div className="relative mx-auto flex max-w-[1200px] flex-col items-center px-5 pb-20 pt-28 text-center md:px-8 md:pb-28 md:pt-40">
        <KineticText
          lines={["Bangun tim agen AI", "untuk bisnismu"]}
          accent={["agen", "AI"]}
          className="heading-hero max-w-[900px] text-white"
        />

        <p className="mt-6 max-w-[560px] animate-fade-up text-[17px] leading-relaxed text-soft [animation-delay:950ms]">
          Riset, konten, iklan, CS, keuangan, sampai SDM. Rekrut agen, rangkai workflow, dan jalankan kampanye dari
          satu workspace.
        </p>

        <div className="mt-9 flex animate-fade-up flex-wrap items-center justify-center gap-3 [animation-delay:1100ms]">
          <Link href="/daftar" className="btn-glow">
            Mulai Gratis
          </Link>
          <Link href="/app" className="btn-ghost">
            Lihat Dashboard <ArrowRight className="size-4" />
          </Link>
        </div>

        <ScrollTilt className="relative mt-28 w-full md:mt-44">
          <DashboardPreview />
          <HeroIcons />
        </ScrollTilt>
        <HeroIconRow />
      </div>
    </ParallaxStage>
  );
}
