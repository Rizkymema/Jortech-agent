import Link from "next/link";
import { MessagesSquare } from "lucide-react";

export default function ChatHome() {
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div className="max-w-sm">
        <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-white/10 bg-white/[0.03]">
          <MessagesSquare className="size-6 text-soft" strokeWidth={1.5} />
        </div>
        <h1 className="mt-5 text-[20px] text-white">Pilih agen untuk mulai chat</h1>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">
          Setiap agen punya keahlian sendiri. Cari berdasarkan nama atau tugas di daftar sebelah kiri, atau lihat profilnya di{" "}
          <Link href="/app/tim" className="text-sky hover:underline">
            Tim AI
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
