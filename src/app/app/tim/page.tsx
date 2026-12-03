"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, Copy, Download, MessageSquare, Plus, Search, Sparkles, Wand2 } from "lucide-react";
import { PageContainer } from "@/components/app/page-header";
import { RecruitDialog, useRecruited } from "@/components/app/recruit-dialog";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { TEAM_SKILL_NAME } from "@/lib/agent-export";
import { routeAgent } from "@/lib/agent-router";
import { agents, type Agent, type AgentCategory } from "@/lib/data";
import { skillsForAgent } from "@/lib/skills";
import { cn } from "@/lib/utils";

const PAGE = 24;
const categories = Array.from(new Set(agents.map((a) => a.category)));
const countBy = (c: AgentCategory) => agents.filter((a) => a.category === c).length;

const noopSubscribe = () => () => {};
const useOrigin = () => useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");

export default function RecruitPage() {
  const recruited = useRecruited();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<"Semua" | "Direkrut" | AgentCategory>("Semua");
  const [limit, setLimit] = useState(PAGE);
  const [recruiting, setRecruiting] = useState<Agent | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return agents.filter(
      (a) =>
        (category === "Semua" || (category === "Direkrut" ? recruited.has(a.id) : a.category === category)) &&
        (!q || `${a.name} ${a.role} ${a.description} ${a.skills.join(" ")}`.toLowerCase().includes(q)),
    );
    // recruited.ids menentukan isi filter "Direkrut"
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, category, recruited.ids]);

  const pick = (c: typeof category) => {
    setCategory(c);
    setLimit(PAGE);
  };

  return (
    <PageContainer>
      <div className="mb-8 max-w-2xl">
        <div className="mb-2 text-[12px] uppercase tracking-[0.12em] text-sky">Tim AI · {agents.length} agen</div>
        <h1 className="text-[30px] font-normal leading-tight tracking-[-0.01em] text-white md:text-[36px]">Rekrut agen AI ke Claude-mu</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Pasang agen sebagai skill di Claude atau AI lain. Agen bekerja di server Jorgtech lewat MCP: panggil dengan namanya, atau
          sebut tugasnya saja dan agen yang paling cocok dipilih otomatis.
        </p>
      </div>

      <TeamCard />

      {/* filter */}
      <div className="sticky top-0 z-10 -mx-4 mt-10 border-b border-white/[0.06] bg-black/80 px-4 pb-3 pt-3 backdrop-blur-xl md:-mx-6 md:px-6">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative md:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setLimit(PAGE);
              }}
              placeholder="Cari nama, peran, atau keahlian..."
              className="input pl-10"
            />
          </div>
          <div className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
            <Chip active={category === "Semua"} onClick={() => pick("Semua")} label="Semua" count={agents.length} />
            <Chip active={category === "Direkrut"} onClick={() => pick("Direkrut")} label="Direkrut" count={recruited.ids.length} accent />
            {categories.map((c) => (
              <Chip key={c} active={category === c} onClick={() => pick(c)} label={c} count={countBy(c)} />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-6 text-[13px] text-muted">
        {filtered.length} agen{category !== "Semua" ? ` · ${category}` : ""}
        {query ? ` · "${query}"` : ""}
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
        {filtered.slice(0, limit).map((a) => (
          <AgentCard key={a.id} agent={a} recruited={recruited.has(a.id)} onRecruit={() => setRecruiting(a)} />
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="mt-6 rounded-2xl border border-dashed border-white/10 py-16 text-center text-muted">
          {category === "Direkrut" ? "Belum ada agen yang direkrut." : "Tidak ada agen yang cocok."}
        </div>
      )}

      {filtered.length > limit && (
        <div className="mt-8 text-center">
          <button onClick={() => setLimit((n) => n + PAGE)} className="btn-ghost btn-sm">
            Tampilkan lebih banyak ({filtered.length - limit} lagi)
          </button>
        </div>
      )}

      {recruiting && <RecruitDialog agent={recruiting} open onClose={() => setRecruiting(null)} />}
    </PageContainer>
  );
}

function Chip({ active, onClick, label, count, accent }: { active: boolean; onClick: () => void; label: string; count: number; accent?: boolean }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] transition",
        active ? "border-white bg-white text-black" : "border-white/10 text-soft hover:border-white/25 hover:text-white",
      )}
    >
      {accent && <Check className="size-3.5" />}
      {label}
      <span className={cn("text-[11.5px]", active ? "text-black/60" : "text-muted")}>{count}</span>
    </button>
  );
}

/** Kartu agen: banner gradien warna agen, avatar, peran, skill, lalu Profil / Chat / Rekrut. */
function AgentCard({ agent, recruited, onRecruit }: { agent: Agent; recruited: boolean; onRecruit: () => void }) {
  const skills = skillsForAgent(agent.id).slice(0, 2);
  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-[#070a0f] transition hover:border-white/20">
      <Link href={`/app/tim/${agent.id}`} className="relative block h-24" aria-label={`Profil ${agent.name}`}>
        {agent.banner ? (
          <>
            <Image src={agent.banner} alt="" fill sizes="(min-width: 1280px) 360px, 50vw" className="object-cover object-[right_top]" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent" />
          </>
        ) : (
          <>
            <div
              className="absolute inset-0"
              style={{
                background: `radial-gradient(120% 140% at 0% 0%, ${agent.colors[0]}55, transparent 55%), radial-gradient(120% 140% at 100% 100%, ${agent.colors[1]}50, transparent 60%), #0b0f17`,
              }}
            />
            <div className="absolute inset-0 opacity-[0.15] [background-image:linear-gradient(rgb(255_255_255/0.5)_1px,transparent_1px),linear-gradient(90deg,rgb(255_255_255/0.5)_1px,transparent_1px)] [background-size:18px_18px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
          </>
        )}
        <span className="absolute right-3 top-3 rounded-full bg-black/40 px-2 py-0.5 text-[11px] text-soft backdrop-blur">{agent.category}</span>
      </Link>

      <div className="relative flex flex-1 flex-col px-4 pb-4">
        <div className="-mt-6 flex items-end justify-between">
          <Link href={`/app/tim/${agent.id}`} className="rounded-full ring-4 ring-[#070a0f]">
            <AgentAvatar name={agent.name} colors={agent.colors} src={agent.avatar} size="lg" />
          </Link>
          {recruited && (
            <span className="mb-1 flex items-center gap-1 rounded-full bg-emerald-400/15 px-2 py-0.5 text-[11px] text-emerald-300">
              <Check className="size-3" /> Direkrut
            </span>
          )}
        </div>
        <Link href={`/app/tim/${agent.id}`} className="mt-3">
          <div className="text-[16px] text-white group-hover:underline group-hover:decoration-white/30 group-hover:underline-offset-4">{agent.name}</div>
          <div className="text-[12.5px] text-soft">{agent.role}</div>
        </Link>
        <p className="mt-2 line-clamp-2 text-[13px] leading-relaxed text-muted">{agent.description}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {skills.map((s) => (
            <span key={s.id} className="flex items-center gap-1.5 rounded-md border border-white/[0.08] px-2 py-0.5 text-[11.5px] text-soft">
              <span className={cn("size-1.5 rounded-full", s.source === "skills.sh" ? "bg-sky" : s.source === "github" ? "bg-emerald-400" : "bg-amber")} />
              {s.name}
            </span>
          ))}
        </div>
        <div className="mt-auto flex items-center gap-2 pt-4">
          <Link href={`/chat/${agent.id}`} className="btn-ghost btn-sm !h-9 !px-3" aria-label={`Chat dengan ${agent.name}`} title="Chat">
            <MessageSquare className="size-4" />
          </Link>
          <button onClick={onRecruit} className={cn("btn-sm !h-9 flex-1", recruited ? "btn-ghost" : "btn-light")}>
            {recruited ? (
              <>
                <Check className="size-4" /> Pasang lagi
              </>
            ) : (
              <>
                <Plus className="size-4" /> Rekrut
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

/** Kartu "rekrut seluruh tim" + coba router: tulis tugas, lihat agen yang terpilih otomatis. */
function TeamCard() {
  const origin = useOrigin();
  const [task, setTask] = useState("");
  const [copied, setCopied] = useState(false);
  const route = task.trim().length > 3 ? routeAgent(task) : null;
  const url = `${origin}/api/agents/skill-tim`;
  const install = `mkdir -p ~/.claude/skills/${TEAM_SKILL_NAME} && curl -fsSL "${url}" -o ~/.claude/skills/${TEAM_SKILL_NAME}/SKILL.md`;

  return (
    <section className="panel panel-glow grid gap-6 rounded-3xl p-5 md:p-7 lg:grid-cols-[1.1fr_1fr]">
      <div>
        <div className="flex items-center gap-2 text-[15px] text-white">
          <Sparkles className="size-4 text-amber" /> Rekrut seluruh tim sekaligus
        </div>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
          Satu skill <code className="font-mono text-[12.5px] text-sky">{TEAM_SKILL_NAME}</code> untuk semua agen. Di Claude cukup tulis
          tugasnya, misalnya &quot;buatkan landing page kelas online&quot;, dan agen yang cocok dipilih otomatis. Mau agen tertentu? Tulis
          &quot;pakai Lingga&quot;.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`${url}?format=zip`} className="btn-light btn-sm">
            <Download className="size-4" /> Skill tim (.zip)
          </a>
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(install).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1400);
              });
            }}
            className="btn-ghost btn-sm"
          >
            {copied ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />} Perintah Claude Code
          </button>
          <Link href="/app/integrasi" className="btn-ghost btn-sm">
            Sambungkan MCP <ArrowRight className="size-4" />
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-white/[0.08] bg-black/40 p-4">
        <label htmlFor="router-try" className="flex items-center gap-2 text-[13px] text-soft">
          <Wand2 className="size-4 text-sky" /> Coba: siapa yang mengerjakan tugasmu?
        </label>
        <input
          id="router-try"
          value={task}
          onChange={(e) => setTask(e.target.value)}
          placeholder="mis. hitung PPh 21 karyawan gaji 8 juta"
          className="input mt-2"
        />
        <div className="mt-3 min-h-[64px]">
          {route ? (
            <Link href={`/app/tim/${route.agent.id}`} className="flex items-center gap-3 rounded-xl p-2 transition hover:bg-white/[0.04]">
              <AgentAvatar name={route.agent.name} colors={route.agent.colors} src={route.agent.avatar} size="md" />
              <div className="min-w-0">
                <div className="text-[14px] text-white">
                  {route.agent.name} <span className="text-soft">· {route.agent.role}</span>
                </div>
                <div className="truncate text-[12px] text-muted">
                  {route.explicit ? "Disebut langsung" : `Dipilih karena: ${route.reasons.join(", ")}`}
                </div>
              </div>
            </Link>
          ) : (
            <p className="p-2 text-[12.5px] text-muted">Ketik tugas untuk melihat agen yang dipilih otomatis.</p>
          )}
        </div>
      </div>
    </section>
  );
}
