import type { CSSProperties } from "react";
import { ChevronDown, FolderKanban, FolderOpen, LayoutDashboard, Search, Sparkles, Users } from "lucide-react";
import { Counter } from "@/components/ui/counter";
import { LogoMark, Wordmark } from "@/components/ui/logo";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { agents } from "@/lib/data";

/** Mockup dashboard di hero (statis, ringan, responsif). */
export function DashboardPreview() {
  const stats = [
    { label: "Tugas selesai", n: 1248, delta: "+18% dari kemarin", color: "#ff8a1f" },
    { label: "Konten dibuat", n: 312, delta: "+9% dari kemarin", color: "#7da4ff" },
    { label: "Leads masuk", n: 87, delta: "+24% dari kemarin", color: "#34d399" },
    { label: "Jam dihemat", n: 164, delta: "+12% minggu ini", color: "#b06bff" },
  ];
  const team = agents.slice(3, 7);

  return (
    <div className="relative mx-auto w-full max-w-[1080px] text-left">
      <div className="absolute -inset-x-10 -top-10 h-40 bg-[radial-gradient(ellipse_at_center,rgb(59_109_255/0.25),transparent_70%)] blur-2xl" />
      <div className="relative overflow-hidden rounded-[22px] border border-white/10 bg-[#07090d]/90 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] backdrop-blur-xl">
        <div className="flex">
          {/* sidebar */}
          <aside className="hidden w-[200px] shrink-0 border-r border-white/[0.06] p-4 md:block">
            <div className="flex items-center gap-2 px-1">
              <LogoMark className="size-6" />
              <Wordmark className="h-2.5" />
            </div>
            <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg bg-white/[0.04] p-1 text-[11px]">
              <span className="rounded-md py-1 text-center text-muted">Klien</span>
              <span className="rounded-md bg-white/10 py-1 text-center text-white">Bisnis</span>
            </div>
            <ul className="mt-5 space-y-1 text-[12.5px]">
              {[
                { icon: LayoutDashboard, label: "Ringkasan", active: true },
                { icon: FolderKanban, label: "Proyek" },
                { icon: Sparkles, label: "Studio" },
                { icon: Users, label: "Tim AI" },
                { icon: FolderOpen, label: "Berkas" },
              ].map((n) => (
                <li
                  key={n.label}
                  className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 ${
                    n.active ? "bg-white/[0.07] text-white" : "text-muted"
                  }`}
                >
                  <n.icon className="size-3.5" strokeWidth={1.6} />
                  {n.label}
                </li>
              ))}
            </ul>
          </aside>

          {/* konten */}
          <div className="min-w-0 flex-1 p-4 md:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[15px] md:text-[18px]">
                <Sparkles className="size-4 text-amber" />
                Tim AI
              </div>
              <div className="hidden h-8 w-56 items-center gap-2 rounded-lg border border-white/10 bg-white/[0.04] px-3 text-[11px] text-muted sm:flex">
                <Search className="size-3.5" /> Cari agen AI...
              </div>
              <div className="flex items-center gap-2 text-[11px]">
                <div className="size-7 rounded-full bg-[linear-gradient(135deg,#ff8a1f,#3b6dff)]" />
                <span className="hidden sm:inline">Workspace</span>
                <ChevronDown className="size-3 text-muted" />
              </div>
            </div>

            <div className="mt-4 grid gap-3 lg:grid-cols-[1.25fr_1fr]">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="text-[13px]">Ringkasan hari ini</div>
                <div className="text-[10.5px] text-muted">Kinerja tim agen AI</div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {stats.map((s, i) => (
                    <div key={s.label} className="rounded-xl border border-white/[0.06] bg-black/30 p-2.5">
                      <div className="mock-tile size-5 rounded-md" style={{ background: s.color, "--c": s.color, "--delay": `${i * 0.45}s` } as CSSProperties} />
                      <div className="mt-2 text-[16px] font-medium tabular-nums"><Counter to={s.n} duration={1800} /></div>
                      <div className="text-[10px] text-soft">{s.label}</div>
                      <div className="mt-0.5 text-[9px] text-sky">{s.delta}</div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="text-[13px]">Aktivitas mingguan</div>
                <svg viewBox="0 0 300 120" className="mt-2 h-[120px] w-full" preserveAspectRatio="none">
                  {[20, 50, 80, 110].map((y) => (
                    <line key={y} x1="0" x2="300" y1={y} y2={y} stroke="rgb(255 255 255 / 0.06)" />
                  ))}
                  <path d="M0,90 C40,40 70,30 110,60 S180,100 220,50 S270,20 300,40" pathLength="1" className="mock-draw" style={{ "--d": "0.2s" } as CSSProperties} fill="none" stroke="#ff8a1f" strokeWidth="2" />
                  <path d="M0,70 C50,90 80,95 120,70 S190,30 230,60 S280,90 300,70" pathLength="1" className="mock-draw" style={{ "--d": "0.55s" } as CSSProperties} fill="none" stroke="#3b6dff" strokeWidth="2" />
                  <path d="M0,100 C30,80 80,60 130,85 S200,70 240,80 S280,60 300,55" pathLength="1" className="mock-draw" style={{ "--d": "0.9s" } as CSSProperties} fill="none" stroke="#34d399" strokeWidth="2" opacity="0.8" />
                </svg>
                <div className="mt-1 flex gap-3 text-[9.5px] text-muted">
                  <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-flare" />Konten</span>
                  <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-azure" />Chat CS</span>
                  <span className="flex items-center gap-1"><i className="size-1.5 rounded-full bg-emerald-400" />Riset</span>
                </div>
              </div>
            </div>

            <div className="mt-3 grid gap-3 lg:grid-cols-[1.25fr_0.6fr_0.6fr]">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4">
                <div className="text-[13px]">Agen AI aktif</div>
                <ul className="mt-3 space-y-2.5">
                  {team.map((a, i) => (
                    <li key={a.id} className="flex items-center gap-3 text-[11px]">
                      <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="sm" live />
                      <div className="w-28 min-w-0">
                        <div className="truncate text-white">{a.name}</div>
                        <div className="truncate text-[10px] text-muted">{a.role}</div>
                      </div>
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                        <div
                          className="mock-fill h-full rounded-full"
                          style={{ "--i": i, width: `${[82, 64, 91, 47][i]}%`, background: `linear-gradient(90deg, ${a.colors[0]}, ${a.colors[1]})` } as CSSProperties}
                        />
                      </div>
                      <span className="w-9 text-right text-muted">{[82, 64, 91, 47][i]}%</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 lg:block">
                <div className="text-[13px]">Kredit AI</div>
                <div className="relative mx-auto mt-3 size-24">
                  <svg viewBox="0 0 36 36" className="size-full -rotate-90">
                    <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="3" />
                    <circle cx="18" cy="18" r="15.5" pathLength={100} className="mock-ring" fill="none" stroke="url(#cg)" strokeWidth="3" strokeLinecap="round" />
                    <defs>
                      <linearGradient id="cg"><stop offset="0" stopColor="#ff8a1f" /><stop offset="1" stopColor="#3b6dff" /></linearGradient>
                    </defs>
                  </svg>
                  <div className="absolute inset-0 grid place-items-center text-[15px] tabular-nums"><span><Counter to={68} duration={1700} />%</span></div>
                </div>
              </div>
              <div className="hidden rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 lg:block">
                <div className="text-[13px]">Konten / hari</div>
                <div className="mt-4 flex h-24 items-end gap-1.5">
                  {[40, 70, 55, 90, 65, 80, 100].map((h, i) => (
                    <div key={i} className="mock-bar flex-1 rounded-t-sm bg-gradient-to-t from-azure/30 to-azure" style={{ height: `${h}%`, "--i": i } as CSSProperties}>
                      <div className="h-1/3 rounded-t-sm bg-flare/80" />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
