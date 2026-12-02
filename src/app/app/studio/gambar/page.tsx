"use client";

import { useState } from "react";
import { Download, ImageIcon, Sparkles, Trash2, Wand2 } from "lucide-react";
import { DemoNotice, PageContainer, PageHeader } from "@/components/app/page-header";
import { GenerativeArt, downloadArt } from "@/components/ui/generative-art";
import { KEYS, usePersistentState } from "@/lib/store";
import { cn, createId, slugify } from "@/lib/utils";

type Generation = { id: string; prompt: string; model: string; ratio: string; style: string; createdAt: string };

const MODELS = ["Nano Banana Pro", "Flux 2 Pro", "Imagen 4", "Seedream 4"];
const RATIOS = [
  { id: "1:1", w: 1, h: 1 },
  { id: "4:5", w: 4, h: 5 },
  { id: "16:9", w: 16, h: 9 },
  { id: "9:16", w: 9, h: 16 },
];
const STYLES = ["Fotorealistis", "Sinematik", "Ilustrasi 3D", "Minimalis", "Neon"];
const IDEAS = [
  "Foto produk botol parfum di atas batu, cahaya senja, latar kabut",
  "Poster promo 12.12 untuk toko sepatu, gaya futuristik",
  "Ilustrasi kedai kopi kecil di malam hujan, lampu hangat",
];
const NO_GENERATIONS: Generation[] = [];

export default function ImageStudioPage() {
  const [gallery, setGallery] = usePersistentState<Generation[]>(KEYS.gallery, NO_GENERATIONS);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState(MODELS[0]);
  const [ratio, setRatio] = useState(RATIOS[0].id);
  const [style, setStyle] = useState(STYLES[0]);
  const [count, setCount] = useState(2);
  const [loading, setLoading] = useState(0);

  function generate() {
    const text = prompt.trim();
    if (!text || loading) return;
    setLoading(count);
    window.setTimeout(() => {
      const now = new Date().toISOString();
      const items: Generation[] = Array.from({ length: count }, () => ({
        id: createId("img"),
        prompt: text,
        model,
        ratio,
        style,
        createdAt: now,
      }));
      setGallery((prev) => [...items, ...prev].slice(0, 60));
      setLoading(0);
    }, 1800);
  }

  const ratioOf = (id: string) => RATIOS.find((r) => r.id === id) ?? RATIOS[0];

  return (
    <PageContainer>
      <PageHeader title="Studio Gambar" description="Hasilkan visual berkualitas tinggi dari satu prompt." />

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <aside className="panel h-fit space-y-5 rounded-3xl p-5 lg:sticky lg:top-6">
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-soft">Prompt</span>
            <textarea
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) generate();
              }}
              placeholder="Gambarkan visual yang kamu mau..."
              className="input min-h-[120px]"
            />
          </label>
          <div className="flex flex-wrap gap-1.5">
            {IDEAS.map((i) => (
              <button key={i} onClick={() => setPrompt(i)} className="rounded-lg border border-white/10 px-2.5 py-1 text-left text-[12px] text-muted hover:border-white/25 hover:text-soft">
                <Wand2 className="mr-1 inline size-3" />
                {i.slice(0, 34)}…
              </button>
            ))}
          </div>

          <label className="block">
            <span className="mb-1.5 block text-[13px] text-soft">Model</span>
            <select value={model} onChange={(e) => setModel(e.target.value)} className="input">
              {MODELS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
          </label>

          <div>
            <span className="mb-1.5 block text-[13px] text-soft">Rasio</span>
            <div className="grid grid-cols-4 gap-2">
              {RATIOS.map((r) => (
                <button
                  key={r.id}
                  onClick={() => setRatio(r.id)}
                  className={cn(
                    "flex flex-col items-center gap-1.5 rounded-xl border py-2.5 text-[12px] transition",
                    ratio === r.id ? "border-white/60 bg-white/[0.08] text-white" : "border-white/10 text-muted hover:border-white/25",
                  )}
                >
                  <span className="block rounded-[3px] border border-current" style={{ width: 18 * Math.min(1, r.w / r.h), height: 18 * Math.min(1, r.h / r.w) }} />
                  {r.id}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] text-soft">Gaya</span>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((s) => (
                <button
                  key={s}
                  onClick={() => setStyle(s)}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-[12.5px] transition",
                    style === s ? "border-white bg-white text-black" : "border-white/10 text-soft hover:border-white/25",
                  )}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-[13px] text-soft">Jumlah gambar</span>
            <div className="grid grid-cols-4 gap-2">
              {[1, 2, 3, 4].map((n) => (
                <button
                  key={n}
                  onClick={() => setCount(n)}
                  className={cn("rounded-lg border py-2 text-[13px]", count === n ? "border-white/60 bg-white/[0.08] text-white" : "border-white/10 text-muted")}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          <button onClick={generate} disabled={!prompt.trim() || loading > 0} className="btn-glow w-full">
            <Sparkles className="size-4" /> {loading ? "Membuat gambar..." : `Hasilkan · ${count * 4} kredit`}
          </button>
          <DemoNotice>Pratinjau dibuat secara generatif di browser. Sambungkan API model gambar untuk hasil asli.</DemoNotice>
        </aside>

        <section>
          {gallery.length === 0 && !loading ? (
            <div className="grid min-h-[420px] place-items-center rounded-3xl border border-dashed border-white/10 text-center">
              <div>
                <ImageIcon className="mx-auto size-8 text-muted" strokeWidth={1.4} />
                <div className="mt-3 text-[15px] text-white">Belum ada gambar</div>
                <div className="mt-1 text-[13.5px] text-muted">Tulis prompt di kiri lalu klik Hasilkan.</div>
              </div>
            </div>
          ) : (
            <div className="columns-1 gap-4 sm:columns-2 xl:columns-3 [&>*]:mb-4">
              {Array.from({ length: loading }).map((_, i) => {
                const r = ratioOf(ratio);
                return <div key={`l${i}`} className="skeleton break-inside-avoid rounded-2xl" style={{ aspectRatio: `${r.w}/${r.h}` }} />;
              })}
              {gallery.map((g) => {
                const r = ratioOf(g.ratio);
                return (
                  <figure key={g.id} className="group relative break-inside-avoid overflow-hidden rounded-2xl border border-white/[0.07]">
                    <div className="relative w-full" style={{ aspectRatio: `${r.w}/${r.h}` }}>
                      <GenerativeArt seed={`${g.id}-${g.prompt}`} className="absolute inset-0" />
                    </div>
                    <figcaption className="absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/90 to-transparent p-3 pt-10 opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100">
                      <p className="line-clamp-2 text-[12.5px] text-white">{g.prompt}</p>
                      <div className="mt-1 text-[11px] text-muted">
                        {g.model} · {g.style} · {g.ratio}
                      </div>
                      <div className="pointer-events-auto mt-2 flex gap-1.5">
                        <button
                          onClick={() => downloadArt(`${g.id}-${g.prompt}`, 1024 * (r.w >= r.h ? 1 : r.w / r.h), 1024 * (r.h >= r.w ? 1 : r.h / r.w), `${slugify(g.prompt) || "gambar"}.png`)}
                          className="flex items-center gap-1 rounded-md bg-white/15 px-2 py-1 text-[11.5px] backdrop-blur hover:bg-white/25"
                        >
                          <Download className="size-3" /> Unduh
                        </button>
                        <button
                          onClick={() => setGallery((prev) => prev.filter((x) => x.id !== g.id))}
                          className="flex items-center gap-1 rounded-md bg-white/15 px-2 py-1 text-[11.5px] backdrop-blur hover:bg-white/25"
                        >
                          <Trash2 className="size-3" /> Hapus
                        </button>
                      </div>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </PageContainer>
  );
}
