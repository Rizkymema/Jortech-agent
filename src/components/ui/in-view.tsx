"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Menandai `data-shown="true"` saat elemen masuk layar (sekali).
 * CSS lain memakainya untuk memulai animasi gambar-grafik, isi-batang, dan sebagainya.
 */
export function InView({
  children,
  className,
  threshold = 0.25,
}: {
  children: React.ReactNode;
  className?: string;
  threshold?: number;
}) {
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
      { threshold },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);

  return (
    <div ref={ref} data-shown={shown} className={className}>
      {children}
    </div>
  );
}
