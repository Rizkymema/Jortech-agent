import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatShell } from "@/components/chat/chat-shell";

export const metadata: Metadata = {
  title: "Chat",
};

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  // ChatShell membaca alamat halaman (usePathname); di rute dinamis nilai itu baru ada saat runtime.
  return (
    <Suspense fallback={<div className="flex h-dvh items-center justify-center bg-black text-[14px] text-muted">Memuat chat...</div>}>
      <ChatShell>{children}</ChatShell>
    </Suspense>
  );
}
