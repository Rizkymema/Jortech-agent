"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid } from "lucide-react";
import { creativeStudios } from "@/lib/data";
import { cn } from "@/lib/utils";

/** Bilah tab di atas semua halaman studio. */
export function StudioTabs() {
  const pathname = usePathname();
  const tabs = [{ href: "/app/studio", name: "Semua studio", icon: LayoutGrid }, ...creativeStudios];
  return (
    <div className="sticky top-0 z-20 border-b border-white/[0.06] bg-black/70 backdrop-blur-xl">
      <div className="mx-auto flex max-w-[1240px] gap-1 overflow-x-auto px-4 py-2.5 md:px-8">
        {tabs.map((t) => {
          const active = t.href === "/app/studio" ? pathname === "/app/studio" : pathname.startsWith(t.href);
          return (
            <Link
              key={t.href}
              href={t.href}
              className={cn(
                "flex shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-[13.5px] transition",
                active ? "bg-white text-black" : "text-soft hover:bg-white/[0.06] hover:text-white",
              )}
            >
              <t.icon className="size-4" strokeWidth={1.7} />
              {t.name}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
