"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowUp, Check, Copy, Eye, FileText, PanelLeftOpen, RotateCcw, Square, Trash2 } from "lucide-react";
import { ArtifactPanel, type PanelState } from "@/components/chat/artifact-panel";
import { WorkProgress, useElapsed } from "@/components/chat/work-progress";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { Markdown } from "@/components/ui/markdown";
import { getAgent } from "@/lib/data";
import { KEYS, usePersistentState } from "@/lib/store";
import { streamGenerate, useAiStatus, type ChatMessage } from "@/lib/ai-client";
import { documentBody, documentTitle, extractArtifacts, fileSlug, isDocument, parsePlan, previewDocument, progressSteps, stripPlan, type Artifact } from "@/lib/artifacts";
import { SaveToProject } from "./save-to-project";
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
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [panel, setPanelState] = useState<PanelState | null>(null);
  const [sidebarHidden, setSidebarHidden] = usePersistentState<boolean>(KEYS.chatSidebarHidden, false);
  // Seperti Claude: saat pratinjau dibuka, daftar agen disembunyikan agar ruang kerja lega;
  // saat ditutup, kembali seperti semula.
  const sidebarBeforePanel = useRef<boolean | null>(null);
  const setPanel = (next: PanelState | null) => {
    if (next && !panel) {
      sidebarBeforePanel.current = sidebarHidden;
      setSidebarHidden(true);
    } else if (!next && panel && sidebarBeforePanel.current !== null) {
      setSidebarHidden(sidebarBeforePanel.current);
      sidebarBeforePanel.current = null;
    }
    setPanelState(next);
  };
  const [replyMode, setMode] = useState<"live" | "demo" | null>(null);
  const status = useAiStatus();
  // Lencana memakai mode balasan terakhir; sebelum ada balasan, pakai status dari server.
  const mode = replyMode ?? status;
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const busy = streaming !== null;
  const elapsed = useElapsed(busy ? startedAt : null);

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
    const started = Date.now();
    setError(null);
    setMessages(history);
    setStreaming("");
    setStartedAt(started);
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
        const meta = {
          durationMs: Date.now() - started,
          ...(result.usage ? { model: result.usage.model, credits: result.usage.credits } : {}),
        };
        setMessages([...history, { role: "assistant", content: text, meta }]);
        // Seperti artifact di Claude: halaman yang baru jadi langsung dibuka di panel pratinjau.
        const art = extractArtifacts(text)[0];
        if (art && !controller.signal.aborted) setPanel({ kind: "artifact", artifact: art });
      }
    } catch (err) {
      if ((err as Error).name === "AbortError") {
        if (partial.trim()) setMessages([...history, { role: "assistant", content: `${partial}\n\n_(dihentikan)_` }]);
      } else {
        setError((err as Error).message);
      }
    } finally {
      setStreaming(null);
      setStartedAt(null);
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
    <div className="flex h-full min-w-0 flex-1">
      <div className="@container flex h-full min-w-0 flex-1 flex-col">
        {/* header agen */}
        <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-3 @2xl:gap-3 @2xl:px-6">
          <Link href="/chat" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white lg:hidden" aria-label="Kembali ke daftar agen">
            <ArrowLeft className="size-4" />
          </Link>
          {sidebarHidden && (
            <button
              onClick={() => setSidebarHidden(false)}
              className="hidden size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white lg:grid"
              aria-label="Tampilkan daftar agen"
              title="Tampilkan daftar agen"
            >
              <PanelLeftOpen className="size-4" />
            </button>
          )}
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
                "hidden shrink-0 rounded-md px-2 py-1 text-[11.5px] @xl:inline",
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
                setPanel(null);
              }}
              className="flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-muted hover:bg-white/5 hover:text-white"
              title="Bersihkan percakapan"
            >
              <Trash2 className="size-3.5" /> <span className="hidden @lg:inline">Bersihkan</span>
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
                    agentIdOf={agent.id}
                    agentName={agent.name}
                    agentColors={agent.colors}
                    agentAvatar={agent.avatar}
                    canRegenerate={!busy && m.role === "assistant" && i === messages.length - 1}
                    onRegenerate={regenerate}
                    onOpen={setPanel}
                  />
                ))}
                {busy && (
                  <MessageBubble
                    message={{ role: "assistant", content: streaming ?? "" }}
                    agentName={agent.name}
                    agentColors={agent.colors}
                    agentAvatar={agent.avatar}
                    pending
                    elapsedMs={elapsed}
                    onOpen={setPanel}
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

      {panel && <ArtifactPanel state={panel} onClose={() => setPanel(null)} agentId={agentId} />}
    </div>
  );
}

function MessageBubble({
  message,
  agentIdOf,
  agentName,
  agentColors,
  agentAvatar,
  pending,
  elapsedMs = 0,
  canRegenerate,
  onRegenerate,
  onOpen,
}: {
  message: ChatMessage;
  agentIdOf?: string;
  agentName: string;
  agentColors: [string, string];
  agentAvatar?: string;
  pending?: boolean;
  elapsedMs?: number;
  canRegenerate?: boolean;
  onRegenerate?: () => void;
  onOpen: (state: PanelState) => void;
}) {
  const [copied, setCopied] = useState(false);
  const text = message.content;
  const plan = useMemo(() => parsePlan(text), [text]);
  const artifacts = useMemo<Artifact[]>(() => (pending ? [] : extractArtifacts(text)), [pending, text]);
  const doc = !pending && isDocument(text);

  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-white/[0.08] px-4 py-3 text-[15px] leading-relaxed text-white">
          {text}
        </div>
      </div>
    );
  }

  const body = stripPlan(text);
  const openCode = (code: string, lang: string) => {
    const art = extractArtifacts(`\`\`\`${lang}\n${code}\n\`\`\``)[0];
    if (art) onOpen({ kind: "artifact", artifact: art });
  };

  return (
    <div className="flex gap-3">
      <AgentAvatar name={agentName} colors={agentColors} src={agentAvatar} size="sm" className="mt-0.5" />
      <div className="min-w-0 flex-1">
        {pending ? (
          <WorkProgress steps={progressSteps(text, false)} elapsedMs={elapsedMs} finished={false} />
        ) : (
          plan.length > 0 && <WorkProgress steps={progressSteps(text, true)} elapsedMs={message.meta?.durationMs ?? 0} finished />
        )}

        {body && <Markdown text={body} onPreview={pending ? undefined : openCode} />}

        {/* kartu artifact: hasil yang bisa dipratinjau */}
        {artifacts.length > 0 && (
          <div className="mt-3 space-y-2">
            {artifacts.map((a, i) => (
              <button
                key={i}
                onClick={() => onOpen({ kind: "artifact", artifact: a })}
                className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-left transition hover:border-sky/40 hover:bg-white/[0.06]"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sky/15 text-sky">
                  <Eye className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14px] text-white">{a.title}</span>
                  <span className="block text-[12px] text-muted">{a.kind === "svg" ? "Gambar SVG" : "Halaman HTML"} · klik untuk pratinjau</span>
                </span>
              </button>
            ))}
          </div>
        )}

        {!pending && (
          <div className="mt-3 flex flex-wrap gap-1">
            <button
              onClick={() => {
                void navigator.clipboard?.writeText(body).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1500);
                });
              }}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copied ? "Tersalin" : "Salin"}
            </button>
            {doc && (
              <button
                onClick={() => onOpen({ kind: "doc", text, title: documentTitle(text, `Dokumen ${agentName}`) })}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
              >
                <FileText className="size-3.5" /> Buka dokumen (PDF/Word)
              </button>
            )}
            {(doc || artifacts.length > 0) && (
              <SaveToProject
                payload={() =>
                  artifacts.length > 0
                    ? {
                        title: artifacts[0].title,
                        fileName: `${fileSlug(artifacts[0].title)}.${artifacts[0].kind === "svg" ? "svg" : "html"}`,
                        content: artifacts[0].kind === "svg" ? artifacts[0].code : previewDocument(artifacts[0]),
                        mimeType: artifacts[0].kind === "svg" ? "image/svg+xml" : "text/html",
                        agentId: agentIdOf,
                      }
                    : {
                        title: documentTitle(text, `Dokumen ${agentName}`),
                        fileName: `${fileSlug(documentTitle(text, `Dokumen ${agentName}`))}.md`,
                        content: documentBody(text),
                        mimeType: "text/markdown",
                        agentId: agentIdOf,
                      }
                }
              />
            )}
            {canRegenerate && (
              <button
                onClick={onRegenerate}
                className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
              >
                <RotateCcw className="size-3.5" /> Ulangi
              </button>
            )}
            {message.meta?.model && (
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
