import type { CSSProperties } from "react";
import { cn, seededRandom } from "@/lib/utils";

/** Bintang berkedip dengan posisi tetap (acak berbenih, jadi sama di server dan klien). */
const STARS = (() => {
  const rand = seededRandom(20261130);
  return Array.from({ length: 46 }, () => ({
    left: `${(rand() * 100).toFixed(2)}%`,
    top: `${(rand() * 72).toFixed(2)}%`,
    size: 1 + rand() * 1.6,
    dur: 3 + rand() * 4.5,
    delay: -rand() * 6,
    lo: 0.1 + rand() * 0.25,
  }));
})();

/**
 * Latar khas hero: berkas cahaya vertikal oranye → biru,
 * lengkung planet bercahaya, bintang berkedip, dan butiran noise.
 */
export function Aurora({ className, planet = true }: { className?: string; planet?: boolean }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden noise", className)}>
      {/* bintang berkedip */}
      {STARS.map((s, i) => (
        <span
          key={i}
          className="star"
          style={
            {
              left: s.left,
              top: s.top,
              width: s.size,
              height: s.size,
              "--dur": `${s.dur.toFixed(2)}s`,
              "--delay": `${s.delay.toFixed(2)}s`,
              "--lo": s.lo.toFixed(2),
            } as CSSProperties
          }
        />
      ))}

      {/* bintang diam */}
      <div
        className="absolute inset-0 opacity-40"
        style={{
          backgroundImage:
            "radial-gradient(1px 1px at 12% 18%, #fff8, transparent), radial-gradient(1px 1px at 72% 12%, #fff6, transparent), radial-gradient(1px 1px at 38% 32%, #fff5, transparent), radial-gradient(1px 1px at 86% 38%, #fff7, transparent), radial-gradient(1px 1px at 22% 58%, #fff4, transparent), radial-gradient(1px 1px at 58% 8%, #fff6, transparent), radial-gradient(1px 1px at 92% 70%, #fff5, transparent), radial-gradient(1px 1px at 6% 82%, #fff4, transparent)",
        }}
      />

      {/* berkas cahaya */}
      <div className="absolute inset-x-0 top-0 h-[78%]">
        <Beam left="6%" width="9%" color="255 138 31" opacity={0.55} delay="0s" />
        <Beam left="17%" width="7%" color="255 160 60" opacity={0.75} delay="1.2s" />
        <Beam left="27%" width="10%" color="255 120 31" opacity={0.6} delay="0.4s" />
        <Beam left="40%" width="6%" color="255 200 150" opacity={0.5} delay="2s" />
        <Beam left="48%" width="9%" color="140 160 255" opacity={0.55} delay="0.8s" />
        <Beam left="60%" width="8%" color="59 109 255" opacity={0.75} delay="1.6s" />
        <Beam left="71%" width="11%" color="40 90 255" opacity={0.6} delay="0.2s" />
        <Beam left="85%" width="8%" color="255 150 50" opacity={0.45} delay="2.4s" />
      </div>

      {planet && (
        <>
          {/* cahaya cakrawala */}
          <div
            className="absolute left-1/2 top-[56%] h-[60%] w-[140%] -translate-x-1/2 blur-2xl"
            style={{
              background:
                "radial-gradient(ellipse 50% 40% at 50% 50%, rgb(255 255 255 / 0.55), rgb(255 160 80 / 0.25) 35%, rgb(59 109 255 / 0.2) 55%, transparent 70%)",
            }}
          />
          {/* planet */}
          <div
            className="absolute left-1/2 top-[64%] aspect-square w-[190%] -translate-x-1/2 rounded-full md:w-[150%]"
            style={{
              background: "radial-gradient(circle at 50% 0%, #0a1024 0%, #020309 30%, #000 60%)",
              boxShadow:
                "0 -2px 0 0 rgb(255 255 255 / 0.85), 0 -10px 40px 4px rgb(255 190 120 / 0.55), 0 -30px 120px 30px rgb(59 109 255 / 0.35), inset 0 30px 80px -20px rgb(59 109 255 / 0.45)",
            }}
          />
        </>
      )}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-black" />
    </div>
  );
}

function Beam({
  left,
  width,
  color,
  opacity,
  delay,
}: {
  left: string;
  width: string;
  color: string;
  opacity: number;
  delay: string;
}) {
  return (
    <div
      className="absolute top-0 h-full origin-bottom animate-beam blur-2xl"
      style={{
        left,
        width,
        opacity,
        animationDelay: delay,
        background: `linear-gradient(to top, rgb(${color} / 0.95) 0%, rgb(${color} / 0.45) 45%, transparent 100%)`,
      }}
    />
  );
}
