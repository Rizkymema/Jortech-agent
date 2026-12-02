"use client";

import { useEffect, useRef } from "react";

const fmt = (n: number, decimals: number) =>
  new Intl.NumberFormat("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n);

/**
 * Angka yang menghitung naik saat masuk layar.
 * Nilai akhir sudah ada di HTML server (baik untuk SEO dan tanpa lompatan layout);
 * animasi hanya menulis teks lewat DOM, tanpa state React.
 */
export function Counter({
  to,
  decimals = 0,
  duration = 1600,
  className,
}: {
  to: number;
  decimals?: number;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    let started = false;
    el.textContent = fmt(0, decimals);

    const run = () => {
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        const eased = 1 - Math.pow(2, -10 * p); // easeOutExpo
        el.textContent = fmt(to * (p >= 1 ? 1 : eased), decimals);
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(
      (entries) => {
        if (!started && entries.some((e) => e.isIntersecting)) {
          started = true;
          io.disconnect();
          run();
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = fmt(to, decimals);
    };
  }, [to, decimals, duration]);

  return (
    <span ref={ref} className={className}>
      {fmt(to, decimals)}
    </span>
  );
}
