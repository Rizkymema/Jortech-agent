"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/ui/logo";
import { cn } from "@/lib/utils";

const links = [
  { href: "#solusi", label: "Solusi AI" },
  { href: "#fitur", label: "Fitur" },
  { href: "#harga", label: "Harga" },
  { href: "#faq", label: "FAQ" },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "bg-black/55 backdrop-blur-xl" : "bg-transparent",
      )}
    >
      <nav className="mx-auto flex h-[76px] max-w-[1200px] items-center justify-between px-5 md:px-8">
        <Logo priority />

        <div className="glass absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 rounded-2xl px-2 py-1.5 md:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="relative rounded-xl px-4 py-2 text-[14px] text-soft transition after:absolute after:inset-x-4 after:bottom-1 after:h-px after:origin-left after:scale-x-0 after:bg-gradient-to-r after:from-flare after:to-azure after:transition-transform after:duration-300 hover:bg-white/5 hover:text-white hover:after:scale-x-100"
            >
              {l.label}
            </a>
          ))}
        </div>

        <div className="hidden items-center gap-3 md:flex">
          <Link href="/masuk" className="px-3 text-[14px] text-soft transition hover:text-white">
            Masuk
          </Link>
          <Link href="/daftar" className="btn-glow btn-sm">
            Mulai Sekarang
          </Link>
        </div>

        <button
          type="button"
          className="grid size-10 place-items-center rounded-xl border border-white/10 bg-white/5 md:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "Tutup menu" : "Buka menu"}
          aria-expanded={open}
        >
          {open ? <X className="size-5" /> : <Menu className="size-5" />}
        </button>
      </nav>

      {open && (
        <div className="border-t border-white/5 bg-black/90 px-5 pb-6 pt-2 backdrop-blur-xl md:hidden">
          <div className="flex flex-col">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="border-b border-white/5 py-3.5 text-[15px] text-soft"
              >
                {l.label}
              </a>
            ))}
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3">
            <Link href="/masuk" className="btn-ghost">
              Masuk
            </Link>
            <Link href="/daftar" className="btn-glow">
              Mulai
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
