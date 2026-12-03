import type { CSSProperties } from "react";
import { seededRandom } from "@/lib/utils";

/** Bintang berkedip di separuh atas. Posisi acak berbenih, jadi sama di server dan klien. */
const STARS = (() => {
  const rand = seededRandom(20261202);
  return Array.from({ length: 44 }, () => ({
    left: `${(rand() * 100).toFixed(2)}%`,
    top: `${(rand() * 58).toFixed(2)}%`,
    size: 1 + rand() * 1.5,
    dur: 3 + rand() * 4.5,
    delay: -rand() * 6,
    lo: 0.12 + rand() * 0.28,
  }));
})();

/** Debu cahaya yang naik pelan dari horizon, seperti partikel di udara. */
const DUST = (() => {
  const rand = seededRandom(20261203);
  return Array.from({ length: 30 }, () => ({
    left: `${(rand() * 100).toFixed(2)}%`,
    top: `${(46 + rand() * 54).toFixed(2)}%`,
    size: 1.6 + rand() * 2.8,
    dur: 15 + rand() * 17,
    delay: -rand() * 32,
    drift: Math.round((rand() - 0.5) * 70),
    peak: 0.3 + rand() * 0.5,
  }));
})();

/**
 * Latar hero: tirai aurora oranye → violet → biru yang bergeser pelan, kabut horizon yang
 * "bernapas", debu cahaya, sapuan cahaya tipis, dan vinyet yang menjaga teks tetap terbaca.
 * Semua gerak memakai transform/opacity saja, jadi ringan dan mati otomatis bila pengguna
 * memilih mengurangi gerakan (lihat prefers-reduced-motion di globals.css).
 */
export function HeroBackdrop() {
  return (
    <div aria-hidden className="noise pointer-events-none absolute inset-0 overflow-hidden">
      {STARS.map((s, i) => (
        <span
          key={`s${i}`}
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

      <div className="hero-bd-curtain hero-bd-curtain--warm" />
      <div className="hero-bd-curtain hero-bd-curtain--violet" />
      <div className="hero-bd-curtain hero-bd-curtain--cool" />
      <div className="hero-bd-bloom" />

      {DUST.map((d, i) => (
        <span
          key={`d${i}`}
          className="hero-bd-dust"
          style={
            {
              left: d.left,
              top: d.top,
              width: d.size,
              height: d.size,
              "--dur": `${d.dur.toFixed(1)}s`,
              "--delay": `${d.delay.toFixed(1)}s`,
              "--drift": `${d.drift}px`,
              "--peak": d.peak.toFixed(2),
            } as CSSProperties
          }
        />
      ))}

      <div className="hero-bd-sweep" />
      <div className="hero-bd-vignette" />
    </div>
  );
}
