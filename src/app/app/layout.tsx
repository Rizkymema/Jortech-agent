import type { Metadata } from "next";
import { Suspense } from "react";
import { AppShell } from "@/components/app/app-shell";

export const metadata: Metadata = {
  title: "Dashboard",
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  // Shell membaca alamat halaman (usePathname); di rute dinamis nilai itu baru ada saat runtime.
  return (
    <Suspense fallback={<ShellFallback />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}

function ShellFallback() {
  return (
    <div className="flex h-dvh bg-black">
      <div className="hidden w-[268px] shrink-0 border-r border-white/[0.06] bg-[#05070b] lg:block" />
      <div className="flex flex-1 flex-col">
        <div className="h-16 border-b border-white/[0.06]" />
        <div className="p-8 text-[14px] text-muted">Memuat...</div>
      </div>
    </div>
  );
}
