"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Panggung parallax: menulis variabel CSS `--mx`/`--my` (posisi pointer, -1..1, dihaluskan)
 * dan `--sy` (progres scroll 0..1) ke elemen akar. Lapisan anak memakai kelas `.px`
 * dengan `--dx`, `--dy`, `--sc` sebagai kedalamannya, mirip kamera yang bergeser di depan lapisan.
 */
export function ParallaxStage({
  children,
  className,
  scrollRange = 900,
}: {
  children: React.ReactNode;
  className?: string;
  scrollRange?: number;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced()) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;
    let running = false;

    const loop = () => {
      cx += (tx - cx) * 0.075;
      cy += (ty - cy) * 0.075;
      el.style.setProperty("--mx", cx.toFixed(4));
      el.style.setProperty("--my", cy.toFixed(4));
      if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001) {
        raf = requestAnimationFrame(loop);
      } else {
        running = false;
      }
    };
    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(loop);
      }
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = Math.max(-1, Math.min(1, ((e.clientY - r.top) / Math.min(r.height, window.innerHeight) - 0.5) * 2));
      kick();
    };
    const onLeave = () => {
      tx = 0;
      ty = 0;
      kick();
    };

    let sTick = false;
    const onScroll = () => {
      if (sTick) return;
      sTick = true;
      requestAnimationFrame(() => {
        sTick = false;
        el.style.setProperty("--sy", Math.max(0, Math.min(1, window.scrollY / scrollRange)).toFixed(4));
      });
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [scrollRange]);

  return (
    <section ref={ref} className={className}>
      {children}
    </section>
  );
}

/**
 * Pembungkus yang meluruskan diri saat di-scroll: awalnya miring ke belakang (rotateX),
 * lalu rata begitu mendekati tengah layar. Juga menandai `data-shown` untuk animasi isi di dalamnya.
 */
export function ScrollTilt({ children, className }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 },
    );
    io.observe(el);

    if (reduced()) return () => io.disconnect();

    let tick = false;
    const update = () => {
      tick = false;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // p = 0 saat atas elemen di 92% tinggi layar, p = 1 saat sudah di 38%.
      const p = Math.max(0, Math.min(1, (vh * 0.92 - r.top) / (vh * 0.54)));
      el.style.setProperty("--p", p.toFixed(4));
    };
    const onScroll = () => {
      if (!tick) {
        tick = true;
        requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      io.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div ref={ref} data-shown={shown} className={cn("scroll-tilt", className)}>
      {children}
    </div>
  );
}
