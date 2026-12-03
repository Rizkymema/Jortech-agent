"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, BadgeCheck, Check, Copy, Download, ExternalLink, MessageSquare, Plus, Sparkles } from "lucide-react";
import { AgentBanner } from "@/components/app/agent-banner";
import { HireToProject } from "@/components/app/hire-to-project";
import { RecruitDialog, useRecruited } from "@/components/app/recruit-dialog";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { Markdown } from "@/components/ui/markdown";
import { mcpPromptCommand, skillName } from "@/lib/agent-export";
import { getAgent } from "@/lib/data";
import { setLaunch } from "@/lib/launch";
import { skillUrl, skillsForAgent } from "@/lib/skills";
import { cn } from "@/lib/utils";

type Tab = "ringkasan" | "jobdesk" | "skill";

export function AgentProfilePage({ agentId }: { agentId: string }) {
  const agent = getAgent(agentId)!;
  const skills = skillsForAgent(agentId);
  const recruited = useRecruited();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("ringkasan");
  const [recruiting, setRecruiting] = useState(false);
  const isRecruited = recruited.has(agentId);

  const startChat = (text?: string) => {
    if (text) setLaunch(agent.id, text);
    router.push(`/chat/${agent.id}`);
  };

  return (
    <div className="animate-page mx-auto w-full max-w-5xl px-4 pb-16 pt-4 md:px-6">
      <Link href="/app/tim" className="mb-3 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-white">
        <ArrowLeft className="size-4" /> Semua agen
      </Link>

      <AgentBanner agent={agent} className="aspect-[16/8] md:aspect-[16/6]" />

      {/* identitas */}
      <div className="relative px-1 md:px-4">
        {/* hanya avatar yang menumpang di banner; nama selalu di latar gelap agar terbaca */}
        <div className="flex items-start justify-between gap-4">
          <div className="-mt-12 rounded-full ring-[5px] ring-black">
            <AgentAvatar name={agent.name} colors={agent.colors} src={agent.avatar} size="xl" />
          </div>
          <div className="flex gap-2 pt-3">
            <button onClick={() => startChat()} className="btn-ghost btn-sm">
              <MessageSquare className="size-4" /> Chat
            </button>
            <button onClick={() => setRecruiting(true)} className={cn("btn-sm", isRecruited ? "btn-ghost" : "btn-glow")}>
              {isRecruited ? (
                <>
                  <Check className="size-4 text-emerald-300" /> Direkrut
                </>
              ) : (
                <>
                  <Plus className="size-4" /> Rekrut
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-3">
          <h1 className="flex items-center gap-1.5 text-[24px] text-white">
            {agent.name} <BadgeCheck className="size-5 text-sky" aria-label="Agen resmi Jorgtech" />
          </h1>
          <div className="text-[14px] text-soft">{agent.role}</div>
          <div className="font-mono text-[12px] text-muted">@{skillName(agent)}</div>
        </div>

        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] text-muted">
          <span>
            <b className="font-medium text-white">{agent.skills.length}</b> keahlian
          </span>
          <span>
            <b className="font-medium text-white">{skills.length}</b> skill terpasang
          </span>
          <span>
            <b className="font-medium text-white">{agent.starters.length}</b> contoh tugas
          </span>
          <span>Model {agent.model}</span>
        </div>
      </div>

      {/* tab */}
      <div role="tablist" className="mt-6 flex gap-6 border-b border-white/[0.08] px-1 md:px-4">
        {(
          [
            ["ringkasan", "Ringkasan"],
            ["jobdesk", "Job desk"],
            ["skill", `Skill (${skills.length})`],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              "-mb-px border-b-2 pb-3 text-[14px] transition",
              tab === id ? "border-sky text-white" : "border-transparent text-muted hover:text-soft",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-6 px-1 md:px-4 lg:grid-cols-[1fr_320px]">
        <div className="min-w-0">
          {tab === "ringkasan" && (
            <div className="space-y-7">
              <section>
                <h2 className="text-[12px] uppercase tracking-[0.08em] text-muted">Tentang</h2>
                <p className="mt-2 text-[15px] leading-relaxed text-soft">{agent.description}</p>
              </section>
              <section>
                <h2 className="text-[12px] uppercase tracking-[0.08em] text-muted">Keahlian</h2>
                <div className="mt-2 flex flex-wrap gap-2">
                  {agent.skills.map((s) => (
                    <span key={s} className="rounded-lg border border-white/[0.08] bg-white/[0.02] px-2.5 py-1 text-[13px] text-soft">
                      {s}
                    </span>
                  ))}
                </div>
              </section>
              <section>
                <h2 className="text-[12px] uppercase tracking-[0.08em] text-muted">Coba minta</h2>
                <div className="mt-2 grid gap-2 sm:grid-cols-2">
                  {agent.starters.map((s) => (
                    <button
                      key={s}
                      onClick={() => startChat(s)}
                      className="flex items-start gap-2 rounded-xl border border-white/[0.08] bg-white/[0.02] p-3 text-left text-[13.5px] text-soft transition hover:border-white/20 hover:text-white"
                    >
                      <Sparkles className="mt-0.5 size-3.5 shrink-0 text-amber" /> {s}
                    </button>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === "jobdesk" && <JobDesk agentId={agent.id} focus={agent.focus ?? agent.description} />}

          {tab === "skill" && (
            <ul className="space-y-3">
              {skills.map((s) => {
                const url = skillUrl(s);
                return (
                  <li key={s.id} className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="text-[15px] text-white">{s.name}</div>
                        <div className="mt-0.5 text-[13px] text-muted">{s.summary}</div>
                      </div>
                      {url ? (
                        <a
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="flex shrink-0 items-center gap-1 rounded-md bg-azure/20 px-2 py-1 text-[11.5px] text-sky hover:underline"
                        >
                          {s.source === "github" ? "GitHub" : "skills.sh"} <ExternalLink className="size-3" />
                        </a>
                      ) : (
                        <span className="shrink-0 rounded-md bg-amber/15 px-2 py-1 text-[11.5px] text-amber">Jorgtech</span>
                      )}
                    </div>
                    <p className="mt-3 border-l-2 border-white/10 pl-3 text-[13px] leading-relaxed text-soft">{s.guide}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
            <div className="text-[14px] text-white">Panggil dari Claude</div>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted">Setelah MCP Jorgtech tersambung, pakai salah satu cara ini:</p>
            <ul className="mt-3 space-y-2 text-[12.5px] text-soft">
              <li>
                <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11.5px] text-sky">/{skillName(agent)}</code> tugasmu
                <span className="text-muted"> (setelah direkrut)</span>
              </li>
              <li>&quot;Pakai {agent.name}, {agent.starters[0].toLowerCase()}&quot;</li>
              <li>
                <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11.5px] text-sky">{mcpPromptCommand(agent)}</code>
                <span className="text-muted"> di Claude Code</span>
              </li>
              <li className="text-muted">Atau cukup tulis tugasnya: agen dipilih otomatis.</li>
            </ul>
          </div>
          <HireToProject agentId={agent.id} />
        </aside>
      </div>

      <RecruitDialog agent={agent} open={recruiting} onClose={() => setRecruiting(false)} />
    </div>
  );
}

/** Job desk lengkap agen (isi SKILL.md yang dipasang saat direkrut), dirender sebagai dokumen. */
function JobDesk({ agentId, focus }: { agentId: string; focus: string }) {
  const [md, setMd] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [raw, setRaw] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/agents/${agentId}/skill`, { cache: "no-store" })
      .then((r) => (r.ok ? r.text() : null))
      .then((text) => {
        if (alive) setMd(text);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [agentId]);

  // Buang frontmatter YAML agar enak dibaca.
  const body = md?.replace(/^---[\s\S]*?---\s*/, "") ?? null;

  return (
    <div className="space-y-6">
      <section>
        <h2 className="text-[12px] uppercase tracking-[0.08em] text-muted">Fokus kerja</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-soft">{focus}</p>
      </section>
      <section>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-[12px] uppercase tracking-[0.08em] text-muted">Job desk lengkap · SKILL.md</h2>
          <div className="flex gap-1">
            <button
              onClick={() => setRaw((v) => !v)}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
            >
              {raw ? "Tampilan dokumen" : "Lihat SKILL.md"}
            </button>
            <button
              onClick={() => {
                if (!md) return;
                void navigator.clipboard?.writeText(md).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1400);
                });
              }}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
            >
              {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />} Salin
            </button>
            <a
              href={`/api/agents/${agentId}/skill?download`}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white"
            >
              <Download className="size-3.5" /> Unduh
            </a>
          </div>
        </div>
        {raw || !body ? (
          <pre className="mt-2 max-h-[560px] overflow-auto whitespace-pre-wrap rounded-2xl border border-white/[0.08] bg-black/50 p-4 font-mono text-[12px] leading-relaxed text-soft">
            {md ?? "Memuat..."}
          </pre>
        ) : (
          <div className="mt-2 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-5 md:p-7">
            <Markdown text={body} />
          </div>
        )}
        <p className="mt-2 text-[12px] text-muted">
          Dipasang saat agen direkrut ke Claude/AI lain, dan dipakai sebagai brief lewat MCP. AI-mu yang mengerjakan, tanpa memakai kredit Jorgtech.
        </p>
      </section>
    </div>
  );
}
