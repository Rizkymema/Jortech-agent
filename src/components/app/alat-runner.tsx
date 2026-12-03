"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Pause, Play, Plus, Sparkles, Square, Trash2 } from "lucide-react";
import { DocumentActions } from "@/components/chat/artifact-panel";
import { Markdown } from "@/components/ui/markdown";
import { documentTitle } from "@/lib/artifacts";
import { streamGenerate, type AiUsage } from "@/lib/ai-client";
import type { ToolDef } from "@/lib/data";
import { modelLabel } from "@/lib/models";
import { formatRupiah } from "@/lib/utils";

export function ToolRunner({ tool }: { tool: ToolDef }) {
  if (tool.kind === "hpp") return <HppCalculator />;
  if (tool.kind === "tts") return <TextToSpeech />;
  return <AiTool tool={tool} />;
}

/* ---------------- Tool berbasis AI ---------------- */

function AiTool({ tool }: { tool: ToolDef }) {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(tool.fields.map((f) => [f.name, f.type === "select" ? (f.options?.[0] ?? "") : ""])),
  );
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const ready = tool.fields.every((f) => f.type === "select" || values[f.name]?.trim());

  async function run() {
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    setOutput("");
    setUsage(null);
    const content = tool.fields.map((f) => `${f.label}: ${values[f.name]}`).join("\n");
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await streamGenerate({
        persona: `tool:${tool.id}`,
        messages: [{ role: "user", content }],
        signal: controller.signal,
        onText: setOutput,
      });
      setUsage(res.usage);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError((err as Error).message);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void run();
        }}
        className="space-y-4"
      >
        {tool.fields.map((f) => (
          <label key={f.name} className="block">
            <span className="mb-1.5 block text-[13px] text-soft">{f.label}</span>
            {f.type === "textarea" ? (
              <textarea
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                placeholder={f.placeholder}
                className="input"
              />
            ) : f.type === "select" ? (
              <select value={values[f.name]} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} className="input">
                {f.options?.map((o) => (
                  <option key={o}>{o}</option>
                ))}
              </select>
            ) : (
              <input
                value={values[f.name]}
                onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
                placeholder={f.placeholder}
                className="input"
              />
            )}
          </label>
        ))}
        <div className="flex gap-2">
          <button type="submit" disabled={!ready || busy} className="btn-glow btn-sm">
            <Sparkles className="size-4" /> {busy ? "Sedang membuat..." : "Jalankan"}
          </button>
          {busy && (
            <button type="button" onClick={() => abortRef.current?.abort()} className="btn-ghost btn-sm">
              <Square className="size-3.5" /> Hentikan
            </button>
          )}
        </div>
      </form>

      {error && <div className="mt-5 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-[14px] text-red-200">{error}</div>}

      {(output || busy) && (
        <div className="mt-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-[13px] text-muted">
              Hasil{usage && !busy ? ` · ${modelLabel(usage.model)} · ${usage.credits} kredit` : ""}
            </span>
            {output && !busy && (
              <button
                onClick={() => {
                  void navigator.clipboard?.writeText(output).then(() => {
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 1400);
                  });
                }}
                className="flex items-center gap-1.5 text-[12.5px] text-muted hover:text-white"
              >
                {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Tersalin" : "Salin"}
              </button>
            )}
          </div>
          {output ? <Markdown text={output} /> : <div className="skeleton h-24 rounded-xl" />}
          {output && !busy && (
            <div className="mt-4 border-t border-white/[0.06] pt-3">
              <DocumentActions text={output} title={documentTitle(output, tool.name)} />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Kalkulator HPP ---------------- */

type Bahan = { nama: string; harga: number; isi: number; pakai: number };

function HppCalculator() {
  const [bahan, setBahan] = useState<Bahan[]>([
    { nama: "Kopi bubuk", harga: 120000, isi: 1000, pakai: 18 },
    { nama: "Susu UHT", harga: 19000, isi: 1000, pakai: 150 },
    { nama: "Gula aren cair", harga: 35000, isi: 1000, pakai: 25 },
    { nama: "Cup + tutup", harga: 75000, isi: 50, pakai: 1 },
  ]);
  const [lain, setLain] = useState(1500);
  const [margin, setMargin] = useState(60);

  const perBahan = bahan.map((b) => (b.isi > 0 ? (b.harga / b.isi) * b.pakai : 0));
  const hpp = perBahan.reduce((s, v) => s + v, 0) + lain;
  const harga = margin < 100 ? hpp / (1 - margin / 100) : 0;
  const hargaBulat = Math.ceil(harga / 500) * 500;
  const untung = hargaBulat - hpp;

  const update = (i: number, patch: Partial<Bahan>) => setBahan(bahan.map((b, j) => (j === i ? { ...b, ...patch } : b)));

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <div className="hidden grid-cols-[1.4fr_1fr_0.8fr_0.8fr_28px] gap-2 text-[11.5px] text-muted sm:grid">
          <span>Bahan</span>
          <span>Harga beli (Rp)</span>
          <span>Isi kemasan</span>
          <span>Pakai/porsi</span>
          <span />
        </div>
        {bahan.map((b, i) => (
          <div key={i} className="grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_1fr_0.8fr_0.8fr_28px]">
            <input className="input col-span-2 !h-10 sm:col-span-1" value={b.nama} onChange={(e) => update(i, { nama: e.target.value })} aria-label="Nama bahan" />
            <NumberInput value={b.harga} onChange={(v) => update(i, { harga: v })} label="Harga beli" />
            <NumberInput value={b.isi} onChange={(v) => update(i, { isi: v })} label="Isi kemasan" />
            <NumberInput value={b.pakai} onChange={(v) => update(i, { pakai: v })} label="Pemakaian per porsi" />
            <button
              onClick={() => setBahan(bahan.filter((_, j) => j !== i))}
              className="grid h-10 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white"
              aria-label="Hapus bahan"
            >
              <Trash2 className="size-4" />
            </button>
          </div>
        ))}
        <button onClick={() => setBahan([...bahan, { nama: "Bahan baru", harga: 0, isi: 1, pakai: 1 }])} className="btn-ghost btn-sm">
          <Plus className="size-4" /> Tambah bahan
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label>
          <span className="mb-1.5 block text-[13px] text-soft">Biaya lain per porsi (Rp)</span>
          <NumberInput value={lain} onChange={setLain} label="Biaya lain" />
        </label>
        <label>
          <span className="mb-1.5 block text-[13px] text-soft">Target margin (%)</span>
          <NumberInput value={margin} onChange={(v) => setMargin(Math.min(95, Math.max(0, v)))} label="Target margin" />
        </label>
      </div>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="HPP per porsi" value={formatRupiah(Math.round(hpp))} />
        <Stat label="Harga jual saran" value={formatRupiah(hargaBulat)} highlight />
        <Stat label="Untung per porsi" value={formatRupiah(Math.round(untung))} />
      </div>
      <p className="text-[12.5px] leading-relaxed text-muted">
        HPP = Σ (harga beli ÷ isi kemasan × pemakaian) + biaya lain. Harga jual = HPP ÷ (1 − margin), dibulatkan ke Rp500
        terdekat.
      </p>
    </div>
  );
}

function NumberInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <input
      type="number"
      inputMode="decimal"
      min={0}
      value={Number.isFinite(value) ? value : 0}
      onChange={(e) => onChange(Number(e.target.value) || 0)}
      className="input !h-10"
      aria-label={label}
    />
  );
}

function Stat({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`rounded-xl border p-3 ${highlight ? "border-amber/30 bg-amber/[0.07]" : "border-white/[0.08] bg-white/[0.02]"}`}>
      <div className="text-[11.5px] text-muted">{label}</div>
      <div className={`mt-1 text-[16px] ${highlight ? "text-amber" : "text-white"}`}>{value}</div>
    </div>
  );
}

/* ---------------- Teks ke suara ---------------- */

function TextToSpeech() {
  const [text, setText] = useState("Halo! Terima kasih sudah berbelanja. Pesananmu sedang kami siapkan dan akan dikirim hari ini.");
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceName, setVoiceName] = useState("");
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);
  const [state, setState] = useState<"idle" | "playing" | "paused">("idle");
  const supported = typeof window !== "undefined" && "speechSynthesis" in window;

  useEffect(() => {
    if (!("speechSynthesis" in window)) return;
    const load = () => {
      const all = window.speechSynthesis.getVoices();
      const sorted = [...all].sort((a, b) => Number(b.lang.startsWith("id")) - Number(a.lang.startsWith("id")));
      setVoices(sorted);
      setVoiceName((cur) => cur || sorted[0]?.name || "");
    };
    load();
    window.speechSynthesis.addEventListener("voiceschanged", load);
    return () => {
      window.speechSynthesis.removeEventListener("voiceschanged", load);
      window.speechSynthesis.cancel();
    };
  }, []);

  function play() {
    if (state === "paused") {
      window.speechSynthesis.resume();
      setState("playing");
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = voices.find((x) => x.name === voiceName);
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    } else {
      u.lang = "id-ID";
    }
    u.rate = rate;
    u.pitch = pitch;
    u.onend = () => setState("idle");
    u.onerror = () => setState("idle");
    window.speechSynthesis.speak(u);
    setState("playing");
  }

  if (!supported) {
    return <p className="text-[14px] text-muted">Browser ini tidak mendukung fitur suara. Coba Chrome atau Edge terbaru.</p>;
  }

  return (
    <div className="space-y-4">
      <textarea value={text} onChange={(e) => setText(e.target.value)} className="input min-h-[160px]" aria-label="Teks" />
      <label className="block">
        <span className="mb-1.5 block text-[13px] text-soft">Suara</span>
        <select value={voiceName} onChange={(e) => setVoiceName(e.target.value)} className="input">
          {voices.length === 0 && <option value="">Suara bawaan</option>}
          {voices.map((v) => (
            <option key={v.name} value={v.name}>
              {v.name} ({v.lang})
            </option>
          ))}
        </select>
      </label>
      <div className="grid grid-cols-2 gap-4">
        <label className="block text-[13px] text-soft">
          Kecepatan {rate.toFixed(1)}×
          <input type="range" min={0.5} max={1.8} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value))} className="mt-2 w-full accent-[#ff8a1f]" />
        </label>
        <label className="block text-[13px] text-soft">
          Nada {pitch.toFixed(1)}
          <input type="range" min={0.5} max={1.8} step={0.1} value={pitch} onChange={(e) => setPitch(Number(e.target.value))} className="mt-2 w-full accent-[#3b6dff]" />
        </label>
      </div>
      <div className="flex gap-2">
        {state === "playing" ? (
          <button
            onClick={() => {
              window.speechSynthesis.pause();
              setState("paused");
            }}
            className="btn-glow btn-sm"
          >
            <Pause className="size-4" /> Jeda
          </button>
        ) : (
          <button onClick={play} disabled={!text.trim()} className="btn-glow btn-sm">
            <Play className="size-4" /> {state === "paused" ? "Lanjutkan" : "Putar"}
          </button>
        )}
        {state !== "idle" && (
          <button
            onClick={() => {
              window.speechSynthesis.cancel();
              setState("idle");
            }}
            className="btn-ghost btn-sm"
          >
            <Square className="size-3.5" /> Stop
          </button>
        )}
      </div>
    </div>
  );
}
