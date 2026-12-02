"use client";

import { useEffect, useRef, useState } from "react";
import { Film, Pause, Play, Sparkles, Trash2 } from "lucide-react";
import { DemoNotice, PageContainer, PageHeader } from "@/components/app/page-header";
import { GenerativeArt } from "@/components/ui/generative-art";
import { KEYS, usePersistentState } from "@/lib/store";
import { cn, createId } from "@/lib/utils";

type VideoJob = { id: string; prompt: string; model: string; duration: number; ratio: string; motion: string; createdAt: string };

const MODELS = [
  { id: "Omni Flash", note: "Baru · gerakan paling natural" },
  { id: "Veo 3.1", note: "Sinematik dengan audio" },
  { id: "Kling 2.5", note: "Gerakan cepat & dinamis" },
  { id: "Hailuo 02", note: "Hemat kredit" },
];
const MOTIONS = ["Statis", "Dolly in", "Orbit", "Pan kiri", "Crane naik", "Handheld"];
const NO_JOBS: VideoJob[] = [];

export default function VideoStudioPage() {
  const [jobs, setJobs] = usePersistentState<VideoJob[]>(KEYS.videos, NO_JOBS);
  const [prompt, setPrompt] = useState("");
  const [model, setModel] = useState(MODELS[0].id);
  const [duration, setDuration] = useState(5);
  const [ratio, setRatio] = useState("16:9");
  const [motion, setMotion] = useState(MOTIONS[1]);
  const [progress, setProgress] = useState<number | null>(null);
  const timer = useRef<number | null>(null);

  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current);
  }, []);

  function generate() {
    const text = prompt.trim();
    if (!text || progress !== null) return;
    setProgress(0);
    let p = 0;
    timer.current = window.setInterval(() => {
      p = Math.min(100, p + 4 + Math.random() * 9);
      setProgress(p);
      if (p >= 100) {
        if (timer.current) window.clearInterval(timer.current);
        timer.current = null;
        setJobs((prev) =>
          [{ id: createId("vid"), prompt: text, model, duration, ratio, motion, createdAt: new Date().toISOString() }, ...prev].slice(0, 30),
        );
        setProgress(null);
      }
    }, 220);
  }

  return (
    <PageContainer>
      <PageHeader title="Studio Video" description="Bikin video dalam hitungan detik. Pilih model, durasi, dan gerakan kamera." />

      <div className="panel panel-glow rounded-3xl p-5 md:p-6">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Contoh: Barista menuang latte art dalam slow motion, cahaya pagi dari jendela, uap kopi terlihat"
          className="input min-h-[100px]"
        />
        <div className="mt-4 grid gap-4 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <span className="mb-1.5 block text-[13px] text-soft">Model</span>
            <div className="grid grid-cols-2 gap-2">
              {MODELS.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setModel(m.id)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-left transition",
                    model === m.id ? "border-white/60 bg-white/[0.08]" : "border-white/10 hover:border-white/25",
                  )}
                >
                  <div className="text-[13px] text-white">{m.id}</div>
                  <div className="text-[11px] text-muted">{m.note}</div>
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <Segmented label="Durasi" options={["5", "8", "10"]} value={String(duration)} onChange={(v) => setDuration(Number(v))} suffix=" dtk" />
            <Segmented label="Rasio" options={["16:9", "9:16", "1:1"]} value={ratio} onChange={setRatio} />
          </div>
          <div>
            <span className="mb-1.5 block text-[13px] text-soft">Gerakan kamera</span>
            <select value={motion} onChange={(e) => setMotion(e.target.value)} className="input" aria-label="Gerakan kamera">
              {MOTIONS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <button onClick={generate} disabled={!prompt.trim() || progress !== null} className="btn-glow mt-4 w-full">
              <Sparkles className="size-4" /> {progress !== null ? `Merender ${Math.round(progress)}%` : `Buat video · ${duration * 6} kredit`}
            </button>
          </div>
        </div>
        {progress !== null && (
          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
            <div className="h-full rounded-full bg-gradient-to-r from-flare to-azure transition-[width]" style={{ width: `${progress}%` }} />
          </div>
        )}
      </div>

      <div className="mt-5">
        <DemoNotice>Pratinjau video dibuat secara generatif di browser. Sambungkan API model video untuk hasil asli.</DemoNotice>
      </div>

      <h3 className="mb-4 mt-10 text-[18px] text-white">Hasil video</h3>
      {jobs.length === 0 ? (
        <div className="grid min-h-[260px] place-items-center rounded-3xl border border-dashed border-white/10 text-center">
          <div>
            <Film className="mx-auto size-8 text-muted" strokeWidth={1.4} />
            <div className="mt-3 text-[15px] text-white">Belum ada video</div>
            <div className="mt-1 text-[13.5px] text-muted">Video yang kamu buat akan muncul di sini.</div>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {jobs.map((j) => (
            <VideoCard key={j.id} job={j} onDelete={() => setJobs((prev) => prev.filter((x) => x.id !== j.id))} />
          ))}
        </div>
      )}
    </PageContainer>
  );
}

function Segmented({
  label,
  options,
  value,
  onChange,
  suffix = "",
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
}) {
  return (
    <div>
      <span className="mb-1.5 block text-[13px] text-soft">{label}</span>
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-white/10 p-1">
        {options.map((o) => (
          <button
            key={o}
            onClick={() => onChange(o)}
            className={cn("rounded-lg py-1.5 text-[12.5px] transition", value === o ? "bg-white text-black" : "text-soft hover:text-white")}
          >
            {o}
            {suffix}
          </button>
        ))}
      </div>
    </div>
  );
}

function VideoCard({ job, onDelete }: { job: VideoJob; onDelete: () => void }) {
  const [playing, setPlaying] = useState(true);
  const aspect = job.ratio === "9:16" ? "9/16" : job.ratio === "1:1" ? "1/1" : "16/9";
  return (
    <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-[#05070b]">
      <div className="relative mx-auto max-h-[420px] overflow-hidden bg-black" style={{ aspectRatio: aspect }}>
        <div className={cn("absolute inset-0", !playing && "[&_canvas]:[animation-play-state:paused]")}>
          <GenerativeArt seed={`${job.id}-${job.prompt}`} animated className="absolute inset-0" />
        </div>
        <button
          onClick={() => setPlaying((v) => !v)}
          className="absolute inset-0 grid place-items-center opacity-0 transition hover:opacity-100"
          aria-label={playing ? "Jeda" : "Putar"}
        >
          <span className="grid size-12 place-items-center rounded-full bg-black/50 backdrop-blur">
            {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
          </span>
        </button>
        <span className="absolute bottom-2 right-2 rounded-md bg-black/60 px-1.5 py-0.5 text-[11px]">0:{String(job.duration).padStart(2, "0")}</span>
      </div>
      <div className="p-4">
        <p className="line-clamp-2 text-[13.5px] text-white">{job.prompt}</p>
        <div className="mt-2 flex items-center justify-between text-[12px] text-muted">
          <span>
            {job.model} · {job.motion} · {job.ratio}
          </span>
          <button onClick={onDelete} className="rounded-md p-1 hover:bg-white/5 hover:text-white" aria-label="Hapus video">
            <Trash2 className="size-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
