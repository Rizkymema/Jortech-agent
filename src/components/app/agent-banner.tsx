import Image from "next/image";
import { GenerativeArt } from "@/components/ui/generative-art";
import type { Agent } from "@/lib/data";
import { cn } from "@/lib/utils";

/**
 * Banner profil agen ala banner profil LinkedIn: tokoh di kanan (gambar Google Flow), teks di kiri.
 * Teks ditulis oleh UI (bukan di gambar) supaya tajam dan tidak salah eja.
 * Sudut kiri bawah dibiarkan kosong untuk avatar bulat yang menumpang.
 */
export function AgentBanner({ agent, className }: { agent: Agent; className?: string }) {
  return (
    <div className={cn("relative overflow-hidden rounded-3xl border border-white/[0.06] bg-[#05070b]", className)}>
      {agent.banner ? (
        // Gambar 16:9 di wadah yang lebih lebar: potong dari bawah (bukan tengah) supaya kepala tokoh tidak terpotong.
        <Image src={agent.banner} alt="" fill priority sizes="(min-width: 1024px) 1000px, 100vw" className="object-cover object-[right_top]" />
      ) : (
        <GenerativeArt seed={`agen-${agent.id}`} className="absolute inset-0" />
      )}
      {/* gelap di kiri untuk teks, sedikit di bawah untuk avatar */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/45 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-black/50 to-transparent" />

      <div className="relative flex h-full max-w-[62%] flex-col justify-center gap-2 px-5 pb-12 pt-5 md:px-8 md:pb-14">
        <span className="w-fit rounded-full border border-white/15 bg-black/30 px-2.5 py-0.5 text-[10.5px] uppercase tracking-[0.12em] text-soft backdrop-blur">
          Agen AI · {agent.category}
        </span>
        <div className="text-[22px] font-medium leading-tight text-white md:text-[30px]">{agent.role}</div>
        <p className="hidden max-w-md text-[13px] leading-snug text-soft md:line-clamp-2 md:block">{agent.description}</p>
        <div className="hidden flex-wrap gap-1.5 sm:flex">
          {agent.skills.slice(0, 3).map((s) => (
            <span
              key={s}
              className="rounded-md px-2 py-0.5 text-[11px] text-black"
              style={{ background: `linear-gradient(135deg, ${agent.colors[0]}, ${agent.colors[1]})` }}
            >
              {s}
            </span>
          ))}
        </div>
      </div>

      <span className="absolute right-4 top-4 flex items-center gap-1.5 rounded-full bg-black/45 px-2.5 py-1 text-[11.5px] text-emerald-300 backdrop-blur">
        <span className="size-1.5 rounded-full bg-emerald-400" /> Siap 24 jam
      </span>
    </div>
  );
}
