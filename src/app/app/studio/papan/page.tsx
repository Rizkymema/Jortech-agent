"use client";

import { useEffect, useRef, useState } from "react";
import { Film, ImageIcon, Play, RotateCcw, StickyNote, Trash2, Type } from "lucide-react";
import { DemoNotice, PageContainer, PageHeader } from "@/components/app/page-header";
import { GenerativeArt } from "@/components/ui/generative-art";
import { KEYS, usePersistentState } from "@/lib/store";
import { cn, createId } from "@/lib/utils";

type NodeType = "prompt" | "image" | "video" | "note";
type CanvasNode = { id: string; type: NodeType; x: number; y: number; text: string; seed?: string };
type Edge = { from: string; to: string };
type CanvasState = { nodes: CanvasNode[]; edges: Edge[] };

const W = 250;
const PORT_Y = 26;
const BOARD = { w: 2200, h: 1400 };

const INITIAL: CanvasState = {
  nodes: [
    { id: "n1", type: "prompt", x: 60, y: 80, text: "Kopi susu gula aren di meja kayu, cahaya pagi, uap tipis" },
    { id: "n2", type: "image", x: 400, y: 40, text: "" },
    { id: "n3", type: "video", x: 740, y: 120, text: "Dolly in pelan" },
    { id: "n4", type: "note", x: 80, y: 330, text: "Tips: tarik titik kanan sebuah kartu ke titik kiri kartu lain untuk menyambungkan." },
  ],
  edges: [
    { from: "n1", to: "n2" },
    { from: "n2", to: "n3" },
  ],
};

const META: Record<NodeType, { label: string; icon: typeof Type; color: string }> = {
  prompt: { label: "Prompt", icon: Type, color: "#ff8a1f" },
  image: { label: "Gambar", icon: ImageIcon, color: "#ff6fb5" },
  video: { label: "Video", icon: Film, color: "#3bd4ff" },
  note: { label: "Catatan", icon: StickyNote, color: "#9ba9c4" },
};

export default function CanvasPage() {
  const [saved, setSaved] = usePersistentState<CanvasState>(KEYS.canvas, INITIAL);
  const [drag, setDrag] = useState<{ id: string; dx: number; dy: number; x: number; y: number } | null>(null);
  const [linking, setLinking] = useState<{ from: string; x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);

  const nodes = saved.nodes.map((n) => (drag && n.id === drag.id ? { ...n, x: drag.x, y: drag.y } : n));
  const byId = new Map(nodes.map((n) => [n.id, n]));

  const pointFromEvent = (e: { clientX: number; clientY: number }) => {
    const rect = boardRef.current!.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  };

  useEffect(() => {
    if (!drag && !linking) return;
    const move = (e: PointerEvent) => {
      const p = pointFromEvent(e);
      if (drag) setDrag({ ...drag, x: Math.max(0, Math.min(BOARD.w - W, p.x - drag.dx)), y: Math.max(0, Math.min(BOARD.h - 80, p.y - drag.dy)) });
      if (linking) setLinking({ ...linking, x: p.x, y: p.y });
    };
    const up = (e: PointerEvent) => {
      if (drag) {
        setSaved((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === drag.id ? { ...n, x: drag.x, y: drag.y } : n)) }));
        setDrag(null);
      }
      if (linking) {
        const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-node-id]")?.dataset.nodeId;
        if (target && target !== linking.from) {
          setSaved((s) =>
            s.edges.some((ed) => ed.from === linking.from && ed.to === target)
              ? s
              : { ...s, edges: [...s.edges, { from: linking.from, to: target }] },
          );
        }
        setLinking(null);
      }
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [drag, linking, setSaved]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if ((e.key === "Delete" || e.key === "Backspace") && selected && tag !== "TEXTAREA" && tag !== "INPUT") {
        removeNode(selected);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function addNode(type: NodeType) {
    const el = boardRef.current?.parentElement;
    const x = (el?.scrollLeft ?? 0) + 80 + Math.round(Math.random() * 120);
    const y = (el?.scrollTop ?? 0) + 80 + Math.round(Math.random() * 120);
    const node: CanvasNode = { id: createId("node"), type, x, y, text: "" };
    setSaved((s) => ({ ...s, nodes: [...s.nodes, node] }));
    setSelected(node.id);
  }

  function removeNode(id: string) {
    setSaved((s) => ({ nodes: s.nodes.filter((n) => n.id !== id), edges: s.edges.filter((e) => e.from !== id && e.to !== id) }));
    setSelected(null);
  }

  function updateNode(id: string, patch: Partial<CanvasNode>) {
    setSaved((s) => ({ ...s, nodes: s.nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)) }));
  }

  /** Kumpulkan teks dari semua node di hulu (prompt, catatan, dan hasil sebelumnya). */
  function upstreamText(id: string, seen = new Set<string>()): string {
    if (seen.has(id)) return "";
    seen.add(id);
    return saved.edges
      .filter((e) => e.to === id)
      .map((e) => {
        const n = saved.nodes.find((x) => x.id === e.from);
        if (!n) return "";
        return [upstreamText(n.id, seen), n.text, n.seed ?? ""].filter(Boolean).join(" · ");
      })
      .filter(Boolean)
      .join(" · ");
  }

  function runNode(id: string) {
    const node = saved.nodes.find((n) => n.id === id);
    if (!node) return;
    const source = upstreamText(id) || node.text;
    updateNode(id, { seed: `${source}-${createId("run")}` });
  }

  return (
    <PageContainer className="max-w-none">
      <PageHeader
        title="Papan Ide"
        description="Rangkai prompt, gambar, dan video di satu kanvas. Sambungkan kartu untuk mengalirkan ide dari satu langkah ke langkah berikutnya."
        actions={
          <>
            {(Object.keys(META) as NodeType[]).map((t) => {
              const Icon = META[t].icon;
              return (
                <button key={t} onClick={() => addNode(t)} className="btn-ghost btn-sm">
                  <Icon className="size-4" style={{ color: META[t].color }} /> {META[t].label}
                </button>
              );
            })}
            <button
              onClick={() => window.confirm("Kembalikan kanvas ke contoh awal?") && setSaved(INITIAL)}
              className="btn-ghost btn-sm"
              aria-label="Reset kanvas"
              title="Reset kanvas"
            >
              <RotateCcw className="size-4" />
            </button>
          </>
        }
      />

      <div className="h-[68vh] min-h-[480px] overflow-auto rounded-3xl border border-white/[0.08] bg-[#04060a]">
        <div
          ref={boardRef}
          className="grid-dots relative"
          style={{ width: BOARD.w, height: BOARD.h }}
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <svg className="pointer-events-none absolute inset-0" width={BOARD.w} height={BOARD.h}>
            <defs>
              <linearGradient id="edge" x1="0" x2="1">
                <stop offset="0" stopColor="#ff8a1f" />
                <stop offset="1" stopColor="#3b6dff" />
              </linearGradient>
            </defs>
            {saved.edges.map((e, i) => {
              const a = byId.get(e.from);
              const b = byId.get(e.to);
              if (!a || !b) return null;
              return <path key={i} d={curve(a.x + W, a.y + PORT_Y, b.x, b.y + PORT_Y)} stroke="url(#edge)" strokeWidth="2" fill="none" opacity="0.85" />;
            })}
            {linking && byId.get(linking.from) && (
              <path
                d={curve(byId.get(linking.from)!.x + W, byId.get(linking.from)!.y + PORT_Y, linking.x, linking.y)}
                stroke="#7da4ff"
                strokeWidth="2"
                strokeDasharray="6 6"
                fill="none"
              />
            )}
          </svg>

          {nodes.map((n) => {
            const meta = META[n.type];
            const Icon = meta.icon;
            return (
              <div
                key={n.id}
                data-node-id={n.id}
                className={cn(
                  "absolute rounded-2xl border bg-[#0b0e14]/95 shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)] backdrop-blur",
                  selected === n.id ? "border-white/40" : "border-white/10",
                  linking && linking.from !== n.id && "ring-1 ring-sky/40",
                )}
                style={{ left: n.x, top: n.y, width: W }}
                onPointerDown={() => setSelected(n.id)}
              >
                {/* port masuk */}
                <span className="absolute -left-[7px] size-3.5 rounded-full border-2 border-[#0b0e14] bg-white/70" style={{ top: PORT_Y - 7 }} />
                {/* port keluar */}
                <button
                  aria-label="Sambungkan"
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    const p = pointFromEvent(e);
                    setLinking({ from: n.id, x: p.x, y: p.y });
                  }}
                  className="absolute -right-[8px] size-4 cursor-crosshair rounded-full border-2 border-[#0b0e14] transition hover:scale-125"
                  style={{ top: PORT_Y - 8, background: meta.color }}
                />

                <div
                  className="flex cursor-grab items-center gap-2 border-b border-white/[0.06] px-3 py-2.5 active:cursor-grabbing"
                  onPointerDown={(e) => {
                    const p = pointFromEvent(e);
                    setDrag({ id: n.id, dx: p.x - n.x, dy: p.y - n.y, x: n.x, y: n.y });
                  }}
                >
                  <Icon className="size-3.5" style={{ color: meta.color }} />
                  <span className="flex-1 text-[12.5px] text-soft">{meta.label}</span>
                  <button
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => removeNode(n.id)}
                    className="rounded p-1 text-muted hover:bg-white/10 hover:text-white"
                    aria-label="Hapus kartu"
                  >
                    <Trash2 className="size-3" />
                  </button>
                </div>

                <div className="p-3">
                  {(n.type === "image" || n.type === "video") && (
                    <div className="mb-2.5 overflow-hidden rounded-xl border border-white/[0.06]">
                      {n.seed ? (
                        <GenerativeArt seed={n.seed} animated={n.type === "video"} className={n.type === "video" ? "aspect-video" : "aspect-square"} />
                      ) : (
                        <div className={cn("grid place-items-center bg-white/[0.02] text-[11.5px] text-muted", n.type === "video" ? "aspect-video" : "aspect-square")}>
                          Belum dijalankan
                        </div>
                      )}
                    </div>
                  )}
                  <textarea
                    value={n.text}
                    onChange={(e) => updateNode(n.id, { text: e.target.value })}
                    placeholder={n.type === "prompt" ? "Tulis prompt..." : n.type === "note" ? "Catatan..." : "Instruksi tambahan (opsional)"}
                    className="h-16 w-full resize-none rounded-lg bg-white/[0.03] p-2 text-[12.5px] leading-snug text-white outline-none placeholder:text-muted/60 focus:bg-white/[0.06]"
                  />
                  {(n.type === "image" || n.type === "video") && (
                    <button onClick={() => runNode(n.id)} className="btn-glow mt-2 !h-8 w-full !text-[12.5px]">
                      <Play className="size-3.5" /> Jalankan
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-4">
        <DemoNotice>
          Hasil gambar/video di kanvas adalah pratinjau generatif. Tekan Delete untuk menghapus kartu terpilih. Kanvas
          tersimpan otomatis di browser ini.
        </DemoNotice>
      </div>
    </PageContainer>
  );
}

function curve(x1: number, y1: number, x2: number, y2: number) {
  const dx = Math.max(60, Math.abs(x2 - x1) * 0.5);
  return `M${x1},${y1} C${x1 + dx},${y1} ${x2 - dx},${y2} ${x2},${y2}`;
}
