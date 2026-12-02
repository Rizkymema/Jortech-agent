"use client";

import { useEffect, useRef } from "react";
import { cn, hashString, seededRandom } from "@/lib/utils";

const PALETTES: string[][] = [
  ["#ff8a1f", "#ffc27a", "#3b6dff", "#7da4ff", "#0a1024"],
  ["#ff6fb5", "#ffac0a", "#b06bff", "#3b6dff", "#12081f"],
  ["#34d399", "#3bd4ff", "#3b6dff", "#a7f3d0", "#03140f"],
  ["#ff5f1f", "#ffd166", "#ff8a1f", "#7c2d12", "#140802"],
  ["#7da4ff", "#e0e7ff", "#3b6dff", "#b06bff", "#060a1a"],
  ["#ffac0a", "#ff6fb5", "#3bd4ff", "#ffffff", "#0b0612"],
];

/** Menggambar visual generatif yang deterministik dari seed ke sebuah canvas. */
export function drawArt(canvas: HTMLCanvasElement, seedInput: string | number, width: number, height: number) {
  const seed = typeof seedInput === "number" ? seedInput : hashString(seedInput);
  const rand = seededRandom(seed);
  const palette = PALETTES[seed % PALETTES.length];
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * dpr);
  canvas.height = Math.round(height * dpr);
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.scale(dpr, dpr);

  // latar
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, palette[4]);
  bg.addColorStop(1, "#000");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // gumpalan cahaya
  ctx.globalCompositeOperation = "lighter";
  const blobs = 5 + Math.floor(rand() * 5);
  for (let i = 0; i < blobs; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const r = (0.25 + rand() * 0.55) * Math.max(width, height);
    const color = palette[Math.floor(rand() * 4)];
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, hexA(color, 0.55 + rand() * 0.3));
    g.addColorStop(0.45, hexA(color, 0.18));
    g.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);
  }

  // berkas vertikal
  const beams = 3 + Math.floor(rand() * 5);
  for (let i = 0; i < beams; i++) {
    const x = rand() * width;
    const w = 8 + rand() * (width * 0.08);
    const color = palette[Math.floor(rand() * 4)];
    const g = ctx.createLinearGradient(0, height, 0, 0);
    g.addColorStop(0, hexA(color, 0.5));
    g.addColorStop(1, hexA(color, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - w / 2, height * rand() * 0.3, w, height);
  }

  // bola / planet
  ctx.globalCompositeOperation = "source-over";
  if (rand() > 0.35) {
    const cx = width * (0.25 + rand() * 0.5);
    const cy = height * (0.35 + rand() * 0.35);
    const r = Math.min(width, height) * (0.14 + rand() * 0.18);
    const sphere = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
    sphere.addColorStop(0, "rgba(255,255,255,0.95)");
    sphere.addColorStop(0.25, hexA(palette[0], 0.9));
    sphere.addColorStop(0.7, hexA(palette[2], 0.85));
    sphere.addColorStop(1, hexA(palette[4], 1));
    ctx.fillStyle = sphere;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.25)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(cx, cy, r * 1.7, r * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    // cakrawala
    const cy = height * (0.72 + rand() * 0.15);
    ctx.fillStyle = "#000";
    ctx.beginPath();
    ctx.ellipse(width / 2, cy + width, width * 1.1, width, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.5;
    ctx.shadowColor = palette[0];
    ctx.shadowBlur = 30;
    ctx.beginPath();
    ctx.ellipse(width / 2, cy + width, width * 1.1, width, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }

  // bintang
  for (let i = 0; i < 70; i++) {
    ctx.fillStyle = `rgba(255,255,255,${0.15 + rand() * 0.6})`;
    const s = rand() * 1.3;
    ctx.fillRect(rand() * width, rand() * height, s, s);
  }

  // butiran
  const grain = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = grain.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rand() - 0.5) * 22;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(grain, 0, 0);
}

function hexA(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

export function GenerativeArt({
  seed,
  className,
  animated = false,
}: {
  seed: string | number;
  className?: string;
  animated?: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    let last = "";
    const render = () => {
      const w = Math.max(1, Math.round(wrap.clientWidth));
      const h = Math.max(1, Math.round(wrap.clientHeight));
      const key = `${w}x${h}`;
      if (key === last) return;
      last = key;
      drawArt(canvas, seed, w, h);
    };
    render();
    const ro = new ResizeObserver(render);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [seed]);

  return (
    <div
      ref={wrapRef}
      className={cn(!/\b(absolute|fixed)\b/.test(className ?? "") && "relative", "overflow-hidden bg-black", className)}
    >
      <canvas
        ref={canvasRef}
        className={cn(
          "absolute inset-0 size-full",
          animated && "origin-center animate-kenburns",
        )}
      />
    </div>
  );
}

/** Unduh visual sebagai PNG resolusi penuh. */
export function downloadArt(seed: string | number, width: number, height: number, filename: string) {
  const canvas = document.createElement("canvas");
  drawArt(canvas, seed, width, height);
  const url = canvas.toDataURL("image/png");
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
}
