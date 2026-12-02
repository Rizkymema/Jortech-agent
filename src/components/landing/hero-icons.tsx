import type { CSSProperties } from "react";
import Image from "next/image";
import { InView } from "@/components/ui/in-view";

type HeroIcon = {
  id: string;
  label: string;
  tone: string;
};

const BY_ID: Record<string, HeroIcon> = {
  gambar: { id: "gambar", label: "Studio Gambar", tone: "#ff6fb5" },
  video: { id: "video", label: "Studio Video", tone: "#3bd4ff" },
  kampanye: { id: "kampanye", label: "Kampanye", tone: "#ffac0a" },
  tim: { id: "tim", label: "Tim AI", tone: "#7da4ff" },
  sinema: { id: "sinema", label: "Sinema", tone: "#ff8a1f" },
  integrasi: { id: "integrasi", label: "Integrasi", tone: "#b06bff" },
};

type Placed = HeroIcon & {
  size: number;
  pos: CSSProperties;
  /** jeda kemunculan (0..0.3) pada progres scroll; makin besar makin akhir */
  o: number;
  /** jarak naik (px) dan putaran awal (derajat) sebelum mendarat */
  ry: number;
  rr: number;
  /** kedalaman parallax pointer */
  dx: number;
  dy: number;
  dur: number;
  delay: number;
};

/** Susunan simetris di kiri-kanan mockup dashboard; ukuran berbeda memberi kesan kedalaman. */
const PLACED: Placed[] = [
  { ...BY_ID.gambar, size: 124, pos: { top: -92, left: -100 }, o: 0, ry: 190, rr: -18, dx: 26, dy: 16, dur: 7.4, delay: 0 },
  { ...BY_ID.tim, size: 104, pos: { top: "37%", left: -128 }, o: 0.12, ry: 160, rr: -12, dx: 16, dy: 9, dur: 8.6, delay: -2.4 },
  { ...BY_ID.kampanye, size: 116, pos: { bottom: -44, left: -84 }, o: 0.24, ry: 140, rr: -9, dx: 30, dy: 18, dur: 6.8, delay: -4.1 },
  { ...BY_ID.video, size: 120, pos: { top: -70, right: -104 }, o: 0.06, ry: 190, rr: 18, dx: -26, dy: 16, dur: 7.9, delay: -1.2 },
  { ...BY_ID.sinema, size: 108, pos: { top: "33%", right: -132 }, o: 0.18, ry: 160, rr: 12, dx: -16, dy: 9, dur: 7.1, delay: -3.3 },
  { ...BY_ID.integrasi, size: 118, pos: { bottom: -50, right: -88 }, o: 0.30, ry: 140, rr: 9, dx: -30, dy: 18, dur: 8.2, delay: -5.2 },
];

function Art({ icon, size }: { icon: HeroIcon; size: number }) {
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <span
        className="absolute -inset-[22%] rounded-full blur-2xl"
        style={{ background: `radial-gradient(circle, ${icon.tone}50, transparent 66%)` }}
      />
      <Image src={`/images/ikon/${icon.id}.jpg`} alt="" fill sizes={`${size + 24}px`} className="icon-art object-contain" />
    </div>
  );
}

/**
 * Ikon 3D (dibuat di Google Flow) yang naik dan mendarat mengikuti progres scroll,
 * satu per satu dengan jeda berbeda. Nilai progres `--p` datang dari ScrollTilt induknya.
 * Hanya tampil di layar lebar; layar kecil memakai HeroIconRow di bawah mockup.
 */
export function HeroIcons() {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-full max-w-[1080px] -translate-x-1/2 xl:block"
    >
      {PLACED.map((i) => (
        <div
          key={i.id}
          className="px absolute"
          style={{ ...i.pos, width: i.size, "--dx": i.dx, "--dy": i.dy } as CSSProperties}
        >
          <div className="rise" style={{ "--o": i.o, "--ry": i.ry, "--rr": i.rr } as CSSProperties}>
            <div className="chip-bob" style={{ "--dur": `${i.dur}s`, "--delay": `${i.delay}s` } as CSSProperties}>
              <Art icon={i} size={i.size} />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

/** Versi layar kecil: baris ikon yang muncul bergantian saat masuk layar. */
export function HeroIconRow() {
  const items = Object.values(BY_ID);
  return (
    <InView className="mt-14 xl:hidden" threshold={0.2}>
      <ul className="mx-auto grid max-w-[640px] grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-6">
        {items.map((icon, i) => (
          <li key={icon.id} className="pop flex flex-col items-center" style={{ "--i": i } as CSSProperties}>
            <div className="chip-bob" style={{ "--dur": `${6.5 + i * 0.6}s`, "--delay": `${-i * 1.1}s` } as CSSProperties}>
              <Art icon={icon} size={88} />
            </div>
            <span className="mt-1 text-center text-[12px] text-soft/90">{icon.label}</span>
          </li>
        ))}
      </ul>
    </InView>
  );
}
