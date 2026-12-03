"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Sparkles, Square } from "lucide-react";
import { DocumentActions } from "@/components/chat/artifact-panel";
import { Markdown } from "@/components/ui/markdown";
import { documentTitle } from "@/lib/artifacts";
import { streamGenerate, type AiUsage } from "@/lib/ai-client";
import { modelLabel } from "@/lib/models";

/** Hook bersama untuk studio yang menghasilkan teks dari satu prompt (Marketing & Cinema). */
export function useStudioWriter(persona: string) {
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mode, setMode] = useState<"live" | "demo" | null>(null);
  const [usage, setUsage] = useState<AiUsage | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  async function run(content: string) {
    if (!content.trim() || busy) return;
    setBusy(true);
    setError(null);
    setOutput("");
    setUsage(null);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await streamGenerate({
        persona,
        messages: [{ role: "user", content }],
        signal: controller.signal,
        onText: setOutput,
      });
      setMode(res.mode);
      setUsage(res.usage);
    } catch (err) {
      if ((err as Error).name !== "AbortError") setError((err as Error).message);
    } finally {
      setBusy(false);
      abortRef.current = null;
    }
  }

  return { output, busy, error, mode, usage, run, stop: () => abortRef.current?.abort() };
}

export function GenerateButton({ busy, disabled, label, onStop }: { busy: boolean; disabled: boolean; label: string; onStop: () => void }) {
  return busy ? (
    <button type="button" onClick={onStop} className="btn-ghost w-full">
      <Square className="size-3.5" /> Hentikan
    </button>
  ) : (
    <button type="submit" disabled={disabled} className="btn-glow w-full">
      <Sparkles className="size-4" /> {label}
    </button>
  );
}

export function OutputPanel({
  output,
  busy,
  error,
  mode,
  usage,
  empty,
}: {
  output: string;
  busy: boolean;
  error: string | null;
  mode: "live" | "demo" | null;
  usage?: AiUsage | null;
  empty: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  if (error) return <div className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-[14px] text-red-200">{error}</div>;
  if (!output && !busy) return <>{empty}</>;
  return (
    <div className="panel rounded-3xl p-6">
      <div className="mb-4 flex items-center justify-between">
        <span className="text-[13px] text-muted">{busy
            ? "Sedang menyusun..."
            : mode === "live"
              ? `Dibuat dengan Claude${usage ? ` · ${modelLabel(usage.model)} · ${usage.credits} kredit` : ""}`
              : "Hasil (mode demo)"}</span>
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
            {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />} {copied ? "Tersalin" : "Salin semua"}
          </button>
        )}
      </div>
      {output ? (
        <>
          <Markdown text={output} />
          {!busy && (
            <div className="mt-5 border-t border-white/[0.06] pt-4">
              <DocumentActions text={output} title={documentTitle(output, "Hasil Studio")} />
            </div>
          )}
        </>
      ) : (
        <div className="space-y-3">
          <div className="skeleton h-5 w-1/3 rounded" />
          <div className="skeleton h-4 w-full rounded" />
          <div className="skeleton h-4 w-5/6 rounded" />
          <div className="skeleton h-4 w-2/3 rounded" />
        </div>
      )}
    </div>
  );
}
