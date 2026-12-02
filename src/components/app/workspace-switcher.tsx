"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { EMPTY_STRING, KEYS, NO_WORKSPACES, usePersistentState, type Workspace } from "@/lib/store";
import { cn, initials } from "@/lib/utils";

const GROUPS: Workspace["group"][] = ["Bisnis", "Klien", "Pribadi"];

/** Pemilih workspace ringkas untuk bilah atas. */
export function WorkspaceSwitcher() {
  const [workspaces] = usePersistentState<Workspace[]>(KEYS.workspaces, NO_WORKSPACES);
  const [activeId, setActiveId] = usePersistentState<string>(KEYS.activeWorkspace, EMPTY_STRING);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const active = workspaces.find((w) => w.id === activeId) ?? workspaces[0];

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!active) {
    return (
      <Link
        href="/app/workspace-baru"
        className="flex h-9 items-center gap-2 rounded-lg border border-dashed border-white/20 px-3 text-[13px] text-soft transition hover:border-white/40 hover:text-white"
      >
        <Plus className="size-4" /> <span className="hidden sm:inline">Workspace baru</span>
      </Link>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-label="Ganti workspace"
        className="flex h-9 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] pl-1.5 pr-2.5 text-[13px] transition hover:bg-white/[0.07]"
      >
        <span className="grid size-6 place-items-center rounded-md text-[10.5px] font-semibold" style={{ background: active.color }}>
          {initials(active.name)}
        </span>
        <span className="hidden max-w-[140px] truncate text-white sm:inline">{active.name}</span>
        <ChevronDown className="size-3.5 text-muted" />
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-64 animate-fade-up rounded-xl border border-white/10 bg-[#0b0e14] p-1.5 shadow-2xl">
          {GROUPS.map((g) => {
            const items = workspaces.filter((w) => w.group === g);
            if (!items.length) return null;
            return (
              <div key={g} className="py-1">
                <div className="px-2.5 pb-1 text-[11px] uppercase tracking-wider text-muted">{g}</div>
                {items.map((w) => (
                  <button
                    key={w.id}
                    onClick={() => {
                      setActiveId(w.id);
                      setOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[13px] hover:bg-white/[0.06]",
                      w.id === active.id ? "text-white" : "text-soft",
                    )}
                  >
                    <span className="size-5 rounded-md" style={{ background: w.color }} />
                    <span className="flex-1 truncate">{w.name}</span>
                    {w.id === active.id && <Check className="size-3.5 text-sky" />}
                  </button>
                ))}
              </div>
            );
          })}
          <div className="mt-1 border-t border-white/[0.06] pt-1.5">
            <Link
              href="/app/workspace-baru"
              onClick={() => setOpen(false)}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] text-white hover:bg-white/[0.06]"
            >
              <Plus className="size-4" /> Workspace baru
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
