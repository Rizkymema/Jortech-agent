"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import { cn } from "@/lib/utils";

/**
 * Kalimat yang menyala kata demi kata mengikuti scroll (tipografi kinetik terikat scroll).
 * Kata awal terang lebih dulu; `dimFrom` menentukan kata ke berapa yang berakhir lebih redup.
 */
export function ScrollWords({
  text,
  dimFrom,
  className,
}: {
  text: string;
  /** Indeks kata pertama yang dibuat lebih redup di akhir (opsional). */
  dimFrom?: number;
  className?: string;
}) {
  const ref = useRef<HTMLParagraphElement>(null);
  const words = text.split(" ");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.style.setProperty("--p", "1");
      return;
    }

    let tick = false;
    const update = () => {
      tick = false;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // mulai menyala saat atas paragraf di 88% layar, selesai saat bawahnya di 45%.
      const p = (vh * 0.88 - r.top) / (vh * 0.43 + r.height);
      el.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(4));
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
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <p ref={ref} aria-label={text} className={cn("sw", className)} style={{ "--p": 1 } as CSSProperties}>
      {words.map((w, i) => (
        <span
          key={i}
          aria-hidden
          className={cn("sw-word", dimFrom != null && i >= dimFrom && "sw-dim")}
          style={{ "--k": (i / words.length).toFixed(3) } as CSSProperties}
        >
          {w}
          {i < words.length - 1 && " "}
        </span>
      ))}
    </p>
  );
}
