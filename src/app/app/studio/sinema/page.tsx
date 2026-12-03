"use client";

import { useMemo, useState } from "react";
import { Clapperboard } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { useActiveModelId } from "@/components/app/model-picker";
import { GenerateButton, OutputPanel, useStudioWriter } from "@/components/app/studio-writer";
import { GenerativeArt } from "@/components/ui/generative-art";
import { estimateCredits } from "@/lib/models";
import { cn } from "@/lib/utils";

const GENRES = ["Iklan produk", "Drama", "Aksi", "Dokumenter", "Horor", "Komedi"];
const MOODS = ["Hangat", "Misterius", "Energik", "Melankolis", "Epik"];
const FORMATS = [
  { id: "2.39:1", label: "Sinema 2.39:1", aspect: "2.39/1" },
  { id: "16:9", label: "Landscape 16:9", aspect: "16/9" },
  { id: "9:16", label: "Vertikal 9:16", aspect: "9/16" },
];

type Shot = { title: string; body: string };

function parseShots(text: string): Shot[] {
  const parts = text.split(/^###\s+/m).slice(1);
  return parts
    .filter((p) => /^shot\s*\d+/i.test(p))
    .map((p) => {
      const [first, ...rest] = p.split("\n");
      return { title: first.trim(), body: rest.join("\n") };
    });
}

function field(body: string, name: string) {
  const m = new RegExp(`\\*\\*${name}:\\*\\*\\s*(.+)`, "i").exec(body);
  return m?.[1]?.trim();
}

export default function CinemaStudioPage() {
  const writer = useStudioWriter("studio:cinema");
  const estimate = estimateCredits(useActiveModelId(), { input: 700, output: 2400 });
  const [logline, setLogline] = useState("");
  const [genre, setGenre] = useState(GENRES[0]);
  const [mood, setMood] = useState(MOODS[0]);
  const [format, setFormat] = useState(FORMATS[0]);
  const shots = useMemo(() => parseShots(writer.output), [writer.output]);

  return (
    <PageContainer>
      <PageHeader title="Studio Sinema" description="Bikin scene sinematik dengan mudah: dari logline jadi storyboard 6 shot lengkap dengan arahan kamera." />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void writer.run(`Logline: ${logline}\nGenre: ${genre}\nMood: ${mood}\nFormat: ${format.label}`);
        }}
        className="panel panel-glow grid gap-4 rounded-3xl p-5 md:grid-cols-[1.6fr_1fr] md:p-6"
      >
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-soft">Logline / ide cerita</span>
          <textarea
            value={logline}
            onChange={(e) => setLogline(e.target.value)}
            placeholder="Contoh: Seorang kurir motor berpacu dengan hujan untuk mengantar kue ulang tahun terakhir malam itu"
            className="input min-h-[132px]"
          />
        </label>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-soft">Genre</span>
              <select value={genre} onChange={(e) => setGenre(e.target.value)} className="input">
                {GENRES.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-soft">Mood</span>
              <select value={mood} onChange={(e) => setMood(e.target.value)} className="input">
                {MOODS.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 p-1">
            {FORMATS.map((f) => (
              <button
                type="button"
                key={f.id}
                onClick={() => setFormat(f)}
                className={cn("rounded-lg py-2 text-[12.5px]", format.id === f.id ? "bg-white text-black" : "text-soft")}
              >
                {f.id}
              </button>
            ))}
          </div>
          <GenerateButton busy={writer.busy} disabled={!logline.trim()} label={`Buat storyboard · ≈${estimate} kredit`} onStop={writer.stop} />
        </div>
      </form>

      {shots.length > 0 && (
        <section className="mt-8">
          <h3 className="mb-4 text-[18px] text-white">Storyboard</h3>
          <div className={cn("grid gap-4", format.id === "9:16" ? "grid-cols-2 md:grid-cols-3 xl:grid-cols-6" : "sm:grid-cols-2 xl:grid-cols-3")}>
            {shots.map((s, i) => (
              <figure key={i} className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#05070b]">
                <div className="relative" style={{ aspectRatio: format.aspect }}>
                  <GenerativeArt seed={`${logline}-${i}-${s.title}`} className="absolute inset-0" />
                  <span className="absolute left-2 top-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] backdrop-blur">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  {field(s.body, "Durasi") && (
                    <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-2 py-0.5 text-[11px] backdrop-blur">
                      {field(s.body, "Durasi")}
                    </span>
                  )}
                </div>
                <figcaption className="p-3.5">
                  <div className="text-[14px] text-white">{s.title.replace(/^shot\s*\d+\s*[—-]\s*/i, "")}</div>
                  {field(s.body, "Kamera") && <div className="mt-1 text-[12px] text-sky">{field(s.body, "Kamera")}</div>}
                  {field(s.body, "Visual") && <p className="mt-1 line-clamp-3 text-[12.5px] text-muted">{field(s.body, "Visual")}</p>}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <div className="mt-8">
        <OutputPanel
          output={writer.output}
          busy={writer.busy}
          error={writer.error}
          mode={writer.mode}
          usage={writer.usage}
          empty={
            <div className="grid min-h-[300px] place-items-center rounded-3xl border border-dashed border-white/10 p-8 text-center">
              <div>
                <Clapperboard className="mx-auto size-8 text-muted" strokeWidth={1.4} />
                <div className="mt-3 text-[15px] text-white">Storyboard akan muncul di sini</div>
                <p className="mx-auto mt-1 max-w-sm text-[13.5px] text-muted">Tulis logline, pilih genre dan mood, lalu klik Buat storyboard.</p>
              </div>
            </div>
          }
        />
      </div>
    </PageContainer>
  );
}
