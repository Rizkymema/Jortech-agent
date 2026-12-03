"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Coins, LayoutDashboard, PanelLeftClose, Search } from "lucide-react";
import { useRecruited } from "@/components/app/recruit-dialog";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { Logo } from "@/components/ui/logo";
import type { ChatMessage } from "@/lib/ai-client";
import { stripPlan } from "@/lib/artifacts";
import { agents, type Agent } from "@/lib/data";
import { KEYS, NO_USER, cleanDemoData, usePersistentState, type User } from "@/lib/store";
import { useCreditsUsed } from "@/lib/use-usage";
import { cn } from "@/lib/utils";

type Filter = "semua" | "direkrut" | "riwayat";
const NO_MESSAGES: ChatMessage[] = [];
const categories = ["Semua kategori", ...Array.from(new Set(agents.map((a) => a.category)))];

/** Baca riwayat semua agen sekali (untuk filter "Riwayat"); daftar per baris memakai state tersinkron. */
function readHistoryIds(): string[] {
  try {
    return agents.filter((a) => (window.localStorage.getItem(KEYS.chat(a.id)) ?? "[]").length > 2).map((a) => a.id);
  } catch {
    return [];
  }
}

/** Aplikasi khusus chat: daftar agen di kiri, percakapan di kanan. */
export function ChatShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const activeId = pathname.startsWith("/chat/") ? pathname.split("/")[2] : null;
  const recruited = useRecruited();
  const [user] = usePersistentState<User | null>(KEYS.user, NO_USER);
  const creditsUsed = useCreditsUsed();
  useEffect(() => cleanDemoData(), []);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("semua");
  const [category, setCategory] = useState(categories[0]);
  const [historyIds, setHistoryIds] = useState<string[]>([]);
  const [sidebarHidden, setSidebarHidden] = usePersistentState<boolean>(KEYS.chatSidebarHidden, false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return agents.filter(
      (a) =>
        (filter === "semua" || (filter === "direkrut" ? recruited.has(a.id) : historyIds.includes(a.id))) &&
        (category === categories[0] || a.category === category) &&
        (!q || `${a.name} ${a.role} ${a.skills.join(" ")}`.toLowerCase().includes(q)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, filter, category, historyIds, recruited.ids]);

  return (
    <div className="flex h-dvh overflow-hidden bg-black">
      {/* daftar agen */}
      <aside
        className={cn(
          "w-full shrink-0 flex-col border-r border-white/[0.06] bg-[#05070b] lg:w-[320px]",
          activeId ? "hidden" : "flex",
          // Di layar lebar daftar agen bisa disembunyikan (tombol di sini dan di header chat).
          activeId && sidebarHidden ? "lg:hidden" : "lg:flex",
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-white/[0.06] px-4">
          <Logo href="/app" />
          <div className="flex items-center gap-1.5">
            {activeId && (
              <button
                onClick={() => setSidebarHidden(true)}
                className="hidden size-9 place-items-center rounded-lg border border-white/10 text-muted hover:text-white lg:grid"
                aria-label="Sembunyikan daftar agen"
                title="Sembunyikan daftar agen"
              >
                <PanelLeftClose className="size-4" />
              </button>
            )}
            <Link
              href="/app"
              className="grid size-9 place-items-center rounded-lg border border-white/10 text-muted hover:text-white"
              aria-label="Kembali ke dashboard"
              title="Dashboard"
            >
              <LayoutDashboard className="size-4" />
            </Link>
          </div>
        </div>

        <div className="space-y-3 border-b border-white/[0.06] p-4">
          <div className="flex items-center justify-between text-[13px]">
            <span className="truncate text-white">{user?.name ?? "Tamu"}</span>
            <Link href="/app/langganan" className="flex items-center gap-1.5 text-muted hover:text-white" title="Kredit terpakai bulan ini">
              <Coins className="size-3.5 text-amber" /> {creditsUsed.toLocaleString("id-ID")} kredit bulan ini
            </Link>
          </div>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari agen..." className="input !h-10 rounded-full pl-10" />
          </div>
          <div className="flex items-center gap-1.5">
            {(
              [
                ["semua", "Semua"],
                ["direkrut", `Direkrut ${recruited.ids.length}`],
                ["riwayat", "Riwayat"],
              ] as [Filter, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                onClick={() => {
                  if (id === "riwayat") setHistoryIds(readHistoryIds());
                  setFilter(id);
                }}
                className={cn(
                  "shrink-0 whitespace-nowrap rounded-full border px-3 py-1 text-[12.5px] transition",
                  filter === id ? "border-amber/60 bg-amber/15 text-amber" : "border-white/10 text-soft hover:text-white",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-9 w-full appearance-none truncate rounded-xl border border-white/10 bg-white/[0.03] pl-3 pr-9 text-[13px] text-soft outline-none hover:border-white/20 focus:border-sky/50"
              aria-label="Kategori"
            >
              {categories.map((c) => (
                <option key={c} value={c} className="bg-black">
                  {c === categories[0] ? "Semua kategori" : c}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          </div>
        </div>

        <ul className="min-h-0 flex-1 overflow-y-auto">
          {list.map((a) => (
            <AgentRow key={a.id} agent={a} active={a.id === activeId} />
          ))}
          {list.length === 0 && (
            <li className="px-6 py-12 text-center text-[13px] text-muted">
              {filter === "direkrut" ? "Belum ada agen yang direkrut." : filter === "riwayat" ? "Belum ada percakapan." : "Agen tidak ditemukan."}
            </li>
          )}
        </ul>
      </aside>

      {/* percakapan */}
      <main className={cn("min-w-0 flex-1 flex-col", activeId ? "flex" : "hidden lg:flex")}>{children}</main>
    </div>
  );
}

function AgentRow({ agent, active }: { agent: Agent; active: boolean }) {
  const [messages] = usePersistentState<ChatMessage[]>(KEYS.chat(agent.id), NO_MESSAGES);
  const ref = useRef<HTMLAnchorElement>(null);

  // Agen yang sedang dibuka selalu terlihat di daftar.
  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: "nearest" });
  }, [active]);
  const last = messages[messages.length - 1];
  const preview = last ? `${last.role === "user" ? "Kamu: " : ""}${stripPlan(last.content).replace(/[#*_>`]/g, "").replace(/\s+/g, " ").trim()}` : "Belum ada chat";

  return (
    <li>
      <Link
        ref={ref}
        href={`/chat/${agent.id}`}
        aria-current={active ? "page" : undefined}
        className={cn(
          "flex items-center gap-3 border-b border-white/[0.04] px-4 py-3 transition",
          active ? "bg-white/[0.07]" : "hover:bg-white/[0.03]",
        )}
      >
        <AgentAvatar name={agent.name} colors={agent.colors} src={agent.avatar} size="md" />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[14px]">
            <span className="text-white">{agent.name}</span> <span className="text-muted">· {agent.role}</span>
          </div>
          <div className={cn("truncate text-[12.5px]", last ? "text-soft" : "text-muted/70")}>{preview}</div>
        </div>
      </Link>
    </li>
  );
}
