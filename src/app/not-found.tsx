import Link from "next/link";
import { Aurora } from "@/components/ui/aurora";

export default function NotFound() {
  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-5 text-center">
      <div className="absolute inset-0">
        <Aurora />
      </div>
      <div className="relative">
        <div className="text-flare text-[120px] font-medium leading-none tracking-tight md:text-[180px]">404</div>
        <h1 className="mt-4 text-[24px] text-white">Halaman tidak ditemukan</h1>
        <p className="mt-2 text-[15px] text-muted">Mungkin tautannya salah atau halamannya sudah dipindah.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/" className="btn-glow">
            Ke beranda
          </Link>
          <Link href="/app" className="btn-ghost">
            Buka dashboard
          </Link>
        </div>
      </div>
    </div>
  );
}
