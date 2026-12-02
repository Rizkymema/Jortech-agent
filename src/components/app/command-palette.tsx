"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Bot, CornerDownLeft, Search, Wrench } from "lucide-react";
import { agents, tools } from "@/lib/data";
import { accountNav, mainNav, studioNav } from "@/lib/nav";
import { cn } from "@/lib/utils";

type Item = { id: string; label: string; hint: string; href: string; group: string };

const ITEMS: Item[] = [
  ...[...mainNav, ...studioNav, ...accountNav].map((n) => ({
    id: n.href,
    label: n.label,
    hint: "Halaman",
    href: n.href,
    group: "Navigasi",
  })),
  ...agents.map((a) => ({
    id: `agent-${a.id}`,
    label: `${a.name} — ${a.role}`,
    hint: a.category,
    href: `/app/tim/${a.id}`,
    group: "Agen AI",
  })),
  ...tools.map((t) => ({
    id: `tool-${t.id}`,
    label: t.name,
    hint: t.category,
    href: `/app/alat?buka=${t.id}`,
    group: "Tool",
  })),
];

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return ITEMS.slice(0, 14);
    return ITEMS.filter((i) => `${i.label} ${i.hint} ${i.group}`.toLowerCase().includes(q)).slice(0, 20);
  }, [query]);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 10);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  if (!open) return null;

  const go = (item: Item | undefined) => {
    if (!item) return;
    onClose();
    setQuery("");
    setCursor(0);
    router.push(item.href);
  };

  return (
    <div className="fixed inset-0 z-[100] grid place-items-start bg-black/70 px-4 pt-[12vh] backdrop-blur-sm" onMouseDown={onClose}>
      <div
        role="dialog"
        aria-label="Pencarian cepat"
        className="mx-auto w-full max-w-xl animate-fade-up overflow-hidden rounded-2xl border border-white/10 bg-[#0a0d13] shadow-[0_40px_120px_-20px_rgb(0_0_0/0.9)]"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/[0.07] px-4">
          <Search className="size-4 text-muted" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setCursor(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setCursor((c) => Math.min(c + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setCursor((c) => Math.max(c - 1, 0));
              } else if (e.key === "Enter") {
                go(results[cursor]);
              } else if (e.key === "Escape") {
                onClose();
              }
            }}
            placeholder="Cari halaman, agen AI, atau tool..."
            className="h-14 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-muted/70"
          />
          <kbd className="rounded-md border border-white/10 px-1.5 py-0.5 text-[11px] text-muted">Esc</kbd>
        </div>
        <ul className="max-h-[50vh] overflow-y-auto p-2">
          {results.length === 0 && <li className="px-3 py-8 text-center text-[14px] text-muted">Tidak ada hasil.</li>}
          {results.map((r, i) => (
            <li key={r.id}>
              <button
                onMouseEnter={() => setCursor(i)}
                onClick={() => go(r)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-[14px]",
                  i === cursor ? "bg-white/[0.07] text-white" : "text-soft",
                )}
              >
                {r.group === "Agen AI" ? (
                  <Bot className="size-4 text-muted" />
                ) : r.group === "Tool" ? (
                  <Wrench className="size-4 text-muted" />
                ) : (
                  <ArrowRight className="size-4 text-muted" />
                )}
                <span className="flex-1 truncate">{r.label}</span>
                <span className="text-[12px] text-muted">{r.hint}</span>
                {i === cursor && <CornerDownLeft className="size-3.5 text-muted" />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
