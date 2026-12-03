"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Coins, LogIn, LogOut, Menu, PanelLeftClose, Search, X } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { WorkspaceSwitcher } from "./workspace-switcher";
import { Notifications } from "./notifications";
import { CommandPalette } from "./command-palette";
import { accountNav, isActive, mainNav, titleFor, type NavItem } from "@/lib/nav";
import { KEYS, NO_USER, START_CREDITS, usePersistentState, type User } from "@/lib/store";
import { cn, initials } from "@/lib/utils";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <div className="flex h-dvh overflow-hidden bg-black">
      {/* sidebar desktop */}
      <aside
        className={cn(
          "hidden shrink-0 border-r border-white/[0.06] bg-[#05070b] transition-[width] duration-300 lg:block",
          collapsed ? "w-0 overflow-hidden border-r-0" : "w-[268px]",
        )}
      >
        <SidebarContent pathname={pathname} onCollapse={() => setCollapsed(true)} />
      </aside>

      {/* sidebar mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[90] lg:hidden">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] animate-fade-up border-r border-white/10 bg-[#05070b]">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 grid size-9 place-items-center rounded-lg text-muted hover:bg-white/5"
              aria-label="Tutup menu"
            >
              <X className="size-4" />
            </button>
            <SidebarContent pathname={pathname} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="relative z-30 flex h-16 shrink-0 items-center gap-3 border-b border-white/[0.06] bg-black/60 px-4 backdrop-blur-xl md:px-6">
          <button
            onClick={() => setMobileOpen(true)}
            className="grid size-9 place-items-center rounded-lg border border-white/10 lg:hidden"
            aria-label="Buka menu"
          >
            <Menu className="size-4" />
          </button>
          {collapsed && (
            <button
              onClick={() => setCollapsed(false)}
              className="hidden size-9 place-items-center rounded-lg border border-white/10 lg:grid"
              aria-label="Tampilkan sidebar"
            >
              <Menu className="size-4" />
            </button>
          )}
          <h1 className="truncate text-[16px] font-normal text-white">{titleFor(pathname)}</h1>

          <button
            onClick={() => setPaletteOpen(true)}
            className="ml-auto hidden h-9 w-72 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.03] px-3 text-[13px] text-muted transition hover:border-white/20 md:flex"
          >
            <Search className="size-4" />
            Cari apa saja...
            <kbd className="ml-auto rounded border border-white/10 px-1.5 text-[11px]">Ctrl K</kbd>
          </button>
          <button
            onClick={() => setPaletteOpen(true)}
            className="ml-auto grid size-9 place-items-center rounded-lg border border-white/10 md:hidden"
            aria-label="Cari"
          >
            <Search className="size-4" />
          </button>
          <Notifications />
          <WorkspaceSwitcher />
        </header>

        <main className="relative min-h-0 flex-1 overflow-y-auto">{children}</main>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
    </div>
  );
}

function SidebarContent({
  pathname,
  onNavigate,
  onCollapse,
}: {
  pathname: string;
  onNavigate?: () => void;
  onCollapse?: () => void;
}) {
  return (
    <div className="flex h-full w-[268px] flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo href="/" />
        {onCollapse && (
          <button
            onClick={onCollapse}
            className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white"
            aria-label="Sembunyikan sidebar"
          >
            <PanelLeftClose className="size-4" />
          </button>
        )}
      </div>

      <Link
        href="/app/langganan"
        onClick={onNavigate}
        title="Klik untuk isi ulang kredit"
        className="mx-3 block rounded-lg border border-white/[0.08] px-3 py-2 transition hover:bg-white/[0.04]"
      >
        <div className="flex items-center justify-between text-[12.5px]">
          <span className="flex items-center gap-1.5 text-muted">
            <Coins className="size-3.5 text-amber" /> Kredit
          </span>
          <CreditBalance />
        </div>
        <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-white/10">
          <CreditBar />
        </div>
      </Link>

      <nav className="mt-3 flex-1 overflow-y-auto px-3 pb-4">
        <div className="mb-2 px-3 text-[11px] uppercase tracking-wider text-muted">Ruang kerja</div>
        <NavGroup items={mainNav} pathname={pathname} onNavigate={onNavigate} />
        <div className="mb-2 mt-6 px-3 text-[11px] uppercase tracking-wider text-muted">Akun</div>
        <NavGroup items={accountNav} pathname={pathname} onNavigate={onNavigate} />
      </nav>

      <UserCard />
    </div>
  );
}

function NavGroup({
  items,
  pathname,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <ul className="space-y-0.5">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              onClick={onNavigate}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition",
                active ? "bg-white/[0.07] text-white" : "text-muted hover:bg-white/[0.04] hover:text-soft",
              )}
            >
              {active && (
                <span className="animate-bar absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-full bg-gradient-to-b from-flare to-azure" />
              )}
              <item.icon className="size-[18px]" strokeWidth={1.6} />
              <span className="flex-1">{item.label}</span>
              {item.badge && (
                <span className="rounded-md bg-azure/20 px-1.5 py-0.5 text-[10.5px] text-sky">{item.badge}</span>
              )}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function UserCard() {
  const router = useRouter();
  const [user, setUser] = usePersistentState<User | null>(KEYS.user, NO_USER);

  if (!user) {
    return (
      <div className="border-t border-white/[0.06] p-4">
        <Link href="/masuk" className="btn-ghost btn-sm w-full">
          <LogIn className="size-4" /> Masuk
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3 border-t border-white/[0.06] p-4">
      <div className="grid size-9 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#ff8a1f,#3b6dff)] text-[13px] font-medium">
        {initials(user.name)}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13.5px] text-white">{user.name}</div>
        <div className="truncate text-[11.5px] text-muted">{user.email}</div>
      </div>
      <button
        onClick={() => {
          setUser(null);
          // Hapus juga cookie sesi login admin (bila login dashboard diaktifkan).
          void fetch("/api/auth/logout", { method: "POST" }).finally(() => router.push("/masuk"));
        }}
        className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white"
        aria-label="Keluar"
        title="Keluar"
      >
        <LogOut className="size-4" />
      </button>
    </div>
  );
}

function CreditBalance() {
  const [credits] = usePersistentState<number>(KEYS.credits, START_CREDITS);
  return <span className="text-soft">{credits.toLocaleString("id-ID")}</span>;
}

function CreditBar() {
  const [credits] = usePersistentState<number>(KEYS.credits, START_CREDITS);
  const pct = Math.max(4, Math.min(100, (credits / 2000) * 100));
  return <div className="h-full rounded-full bg-amber/80" style={{ width: `${pct}%` }} />;
}
