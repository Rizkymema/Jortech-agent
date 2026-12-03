"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUp, Check, Copy, RotateCcw, Square, Trash2 } from "lucide-react";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { Markdown } from "@/components/ui/markdown";
import { getAgent } from "@/lib/data";
import { KEYS, usePersistentState } from "@/lib/store";
import { streamGenerate, useAiStatus, type ChatMessage } from "@/lib/ai-client";
import { clearLaunch, peekLaunch } from "@/lib/launch";
import { modelLabel } from "@/lib/models";
import { ModelPicker } from "./model-picker";
import { cn } from "@/lib/utils";

const NO_MESSAGES: ChatMessage[] = [];

export function AgentChat({ agentId }: { agentId: string }) {
  const agent = getAgent(agentId)!;
  const [messages, setMessages] = usePersistentState<ChatMessage[]>(KEYS.chat(agentId), NO_MESSAGES);
  const [draft, setDraft] = useState("");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [replyMode, setMode] = useState<"live" | "demo" | null>(null);
  const status = useAiStatus();
  // Lencana memakai mode balasan terakhir; sebelum ada balasan, pakai status dari server.
  const mode = replyMode ?? status;
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const busy = streaming !== null;

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: busy ? "auto" : "smooth" });
  }, [messages, streaming, busy]);

  useEffect(() => () => abortRef.current?.abort(), []);

  // Tugas dari kotak peluncur di Ringkasan: kirim otomatis sekali.
  const sendRef = useRef<(text: string) => void>(() => {});
  useEffect(() => {
    sendRef.current = send;
  });
  useEffect(() => {
    const text = peekLaunch(agentId);
    if (!text) return;
    const t = window.setTimeout(() => {
      clearLaunch();
      sendRef.current(text);
    }, 80);
    return () => window.clearTimeout(t);
  }, [agentId]);

  /** Kirim `content` sebagai pesan user setelah riwayat `base`, lalu alirkan balasan agen. */
  async function run(base: ChatMessage[], content: string) {
    const history: ChatMessage[] = [...base, { role: "user", content }];
    setError(null);
    setMessages(history);
    setStreaming("");
    let partial = "";
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await streamGenerate({
        persona: `agent:${agentId}`,
        messages: history,
        signal: controller.signal,
        onText: (t) => {
          partial = t;
          setStreaming(t);
        },
      });
      setMode(result.mode);
      const text = controller.signal.aborted && result.text.trim() ? `${result.text}\n\n_(dihentikan)_` : result.text;
      if (text.trim()) {
        const meta = result.usage ? { model: result.usage.model, credits: result.usage.credits } : undefined;
        setMessages([...history, { role: "assistant", content: text, ...(meta ? { meta } : {}) }]);
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        if (partial.trim()) setMessages([...history, { role: "assistant", content: `${partial}\n\n_(dihentikan)_` }]);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setStreaming(null);
      abortRef.current = null;
      textareaRef.current?.focus();
    }
  }

  function send(text: string) {
    const content = text.trim();
    if (!content || busy) return;
    setDraft("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    void run(messages, content);
  }

  function regenerate() {
    const lastUserIndex = messages.map((m) => m.role).lastIndexOf("user");
    if (lastUserIndex < 0 || busy) return;
    void run(messages.slice(0, lastUserIndex), messages[lastUserIndex].content);
  }

  const empty = messages.length === 0 && !busy;

  return (
    <div className="animate-page flex h-full">
    <div className="flex h-full min-w-0 flex-1 flex-col">
      {/* header agen */}
      <div className="flex items-center gap-3 border-b border-white/[0.06] px-4 py-3 md:px-6">
        <Link href="/chat" className="grid size-9 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white lg:hidden" aria-label="Kembali ke daftar agen">
          <ArrowLeft className="size-4" />
        </Link>
        <Link href={`/app/tim/${agent.id}`} className="flex min-w-0 flex-1 items-center gap-3" title={`Profil ${agent.name}`}>
          <AgentAvatar name={agent.name} colors={agent.colors} src={agent.avatar} size="md" />
          <div className="min-w-0">
            <div className="truncate text-[15px] text-white">
              {agent.name} <span className="text-soft">· {agent.role}</span>
            </div>
            <div className="flex items-center gap-1.5 truncate text-[12px] text-muted">
              <span className="size-1.5 rounded-full bg-emerald-400" /> online · lihat profil
            </div>
          </div>
        </Link>
        {mode && (
          <span
            className={cn(
              "hidden rounded-md px-2 py-1 text-[11.5px] sm:inline",
              mode === "live" ? "bg-emerald-400/15 text-emerald-300" : "bg-amber/15 text-amber",
            )}
          >
            {mode === "live" ? "Terhubung ke Claude" : "Mode demo"}
          </span>
        )}
        {messages.length > 0 && (
          <button
            onClick={() => {
              abortRef.current?.abort();
              setMessages([]);
              setMode(null);
            }}
            className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-muted hover:bg-white/5 hover:text-white"
          >
            <Trash2 className="size-3.5" /> <span className="hidden sm:inline">Bersihkan</span>
          </button>
        )}
      </div>

      {/* pesan */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto w-full max-w-3xl px-4 py-8 md:px-6">
          {empty ? (
            <div className="flex flex-col items-center pt-6 text-center md:pt-14">
              <AgentAvatar name={agent.name} colors={agent.colors} src={agent.avatar} size="xl" />
              <h2 className="mt-5 text-[26px] font-normal tracking-[-0.01em] text-white">Halo, aku {agent.name}</h2>
              <p className="mt-2 max-w-md text-[15px] leading-relaxed text-muted">{agent.description}</p>
              <div className="mt-8 grid w-full gap-2.5 sm:grid-cols-3">
                {agent.starters.map((s) => (
                  <button
                    key={s}
                    onClick={() => void send(s)}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.03] p-3.5 text-left text-[13.5px] text-soft transition hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-7">
              {messages.map((m, i) => (
                <MessageBubble
                  key={i}
                  message={m}
                  agentName={agent.name}
                  agentColors={agent.colors}
                  agentAvatar={agent.avatar}
                  canRegenerate={!busy && m.role === "assistant" && i === messages.length - 1}
                  onRegenerate={regenerate}
                />
              ))}
              {busy && (
                <MessageBubble
                  message={{ role: "assistant", content: streaming ?? "" }}
                  agentName={agent.name}
                  agentColors={agent.colors}
                  agentAvatar={agent.avatar}
                  pending
                />
              )}
              {error && (
                <div className="rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-[14px] text-red-200">{error}</div>
              )}
              {!busy && messages[messages.length - 1]?.role === "user" && (
                <button onClick={regenerate} className="btn-ghost btn-sm">
                  <RotateCcw className="size-4" /> Kirim ulang
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* input */}
      <div className="border-t border-white/[0.06] bg-black/60 px-4 py-4 backdrop-blur md:px-6">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void send(draft);
          }}
          className="mx-auto flex w-full max-w-3xl items-end gap-2 rounded-2xl border border-white/10 bg-white/[0.04] p-2 focus-within:border-sky/50"
        >
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              e.target.style.height = "auto";
              e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                void send(draft);
              }
            }}
            rows={1}
            placeholder={`Tulis tugas untuk ${agent.name}...`}
            className="max-h-[200px] min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-[15px] text-white outline-none placeholder:text-muted/70"
          />
          <div className="mb-0.5 shrink-0">
            <ModelPicker placement="up" />
          </div>
          {busy ? (
            <button
              type="button"
              onClick={() => abortRef.current?.abort()}
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-black"
              aria-label="Hentikan"
            >
              <Square className="size-3.5 fill-current" />
            </button>
          ) : (
            <button
              type="submit"
              disabled={!draft.trim()}
              className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-black transition disabled:opacity-30"
              aria-label="Kirim"
            >
              <ArrowUp className="size-4" />
            </button>
          )}
        </form>
        <p className="mx-auto mt-2 max-w-3xl text-center text-[11.5px] text-muted/80">
          Enter untuk kirim · Shift+Enter baris baru · Periksa kembali hasil penting sebelum dipakai.
        </p>
      </div>
    </div>
    </div>
  );
}

function MessageBubble({
  message,
  agentName,
  agentColors,
  agentAvatar,
  pending,
  canRegenerate,
  onRegenerate,
}: {
  message: ChatMessage;
  agentName: string;
  agentColors: [string, string];
  agentAvatar?: string;
  pending?: boolean;
  canRegenerate?: boolean;
  onRegenerate?: () => void;
}) {
  const [copied, setCopied] = useState(false);

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-white/[0.08] px-4 py-3 text-[15px] leading-relaxed text-white">
          {message.content}
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-3">
      <AgentAvatar name={agentName} colors={agentColors} src={agentAvatar} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1">
        {pending && !message.content ? (
          <div className="flex h-8 items-center gap-1.5">
            {[0, 1, 2].map((i) => (
              <span key={i} className="size-1.5 animate-bounce rounded-full bg-soft" style={{ animationDelay: `${i * 0.15}s` }} />
            ))}
          </div>
        ) : (
          <Markdown text={message.content} />
        )}
        {!pending && (
          <div className="mt-3 flex gap-1">
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(message.content).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Tersalin" : "Salin"}
            </button>
            {canRegenerate && (
              <button
                onClick={onRegenerate}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
              >
                <RotateCcw className="size-3.5" /> Ulangi
              </button>
            )}
            {message.meta && (
              <span className="self-center px-1.5 text-[11.5px] text-muted/80">
                {modelLabel(message.meta.model)} · {message.meta.credits} kredit
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
