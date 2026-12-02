"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { news } from "@/lib/data";
import { KEYS, NO_STRINGS, usePersistentState } from "@/lib/store";
import { cn, formatDate } from "@/lib/utils";

export function Notifications() {
  const [read, setRead] = usePersistentState<string[]>(KEYS.readNews, NO_STRINGS);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const unread = news.filter((n) => !read.includes(n.id)).length;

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

  const markRead = (id: string) => setRead((r) => (r.includes(id) ? r : [...r, id]));

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={`Notifikasi${unread ? `, ${unread} belum dibaca` : ""}`}
        aria-expanded={open}
        className="relative grid size-9 place-items-center rounded-lg border border-white/10 text-soft transition hover:bg-white/[0.06] hover:text-white"
      >
        <Bell className="size-4" data-ring={unread > 0 ? "" : undefined} />
        {unread > 0 && (
          <span className="absolute -right-1 -top-1 grid min-w-[18px] place-items-center rounded-full bg-flare px-1 text-[10.5px] font-semibold text-black">
            <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-flare opacity-40" />
            <span className="relative">{unread}</span>
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+8px)] z-50 w-[340px] animate-fade-up overflow-hidden rounded-2xl border border-white/10 bg-[#0b0e14] shadow-2xl">
          <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-3">
            <span className="text-[14px] text-white">Notifikasi</span>
            {unread > 0 && (
              <button onClick={() => setRead(news.map((n) => n.id))} className="text-[12px] text-sky hover:underline">
                Tandai semua dibaca
              </button>
            )}
          </div>
          <ul className="max-h-[60vh] overflow-y-auto">
            {news.map((n) => {
              const isUnread = !read.includes(n.id);
              return (
                <li key={n.id}>
                  <Link
                    href={n.href ?? "/app"}
                    onClick={() => {
                      markRead(n.id);
                      setOpen(false);
                    }}
                    className={cn("flex gap-3 px-4 py-3 transition hover:bg-white/[0.04]", isUnread && "bg-white/[0.02]")}
                  >
                    <div className="relative size-11 shrink-0 overflow-hidden rounded-lg border border-white/10">
                      <Image src={n.image} alt="" fill sizes="44px" className="object-cover" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className={cn("line-clamp-2 text-[13px] leading-snug", isUnread ? "text-white" : "text-soft")}>{n.title}</div>
                      <div className="mt-0.5 text-[11.5px] text-muted">
                        {n.tag} · {formatDate(n.date)}
                      </div>
                    </div>
                    {isUnread && <span className="mt-1.5 size-2 shrink-0 rounded-full bg-flare" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
