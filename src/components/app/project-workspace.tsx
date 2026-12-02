"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  FileText,
  Globe,
  LayoutDashboard,
  ListTodo,
  MessageCircle,
  Plus,
  Presentation,
  Send,
  Trash2,
  UserPlus,
  Users,
  type LucideIcon,
} from "lucide-react";
import { PageContainer } from "@/components/app/page-header";
import { StatusChip } from "@/components/app/project-ui";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { agents, getAgent } from "@/lib/data";
import { progressOf, type Artifact, type Project, type TaskStatus } from "@/lib/projects";
import { useProjects } from "@/lib/use-projects";
import { KEYS, NO_USER, usePersistentState, type User } from "@/lib/store";
import { cn, createId, formatDate } from "@/lib/utils";

type Tab = "ringkasan" | "tugas" | "tim" | "artefak" | "cs" | "anggota";

const TABS: { id: Tab; label: string; icon: LucideIcon }[] = [
  { id: "ringkasan", label: "Ringkasan", icon: LayoutDashboard },
  { id: "tugas", label: "Tugas", icon: ListTodo },
  { id: "tim", label: "Tim AI", icon: Users },
  { id: "artefak", label: "Artefak", icon: FileText },
  { id: "cs", label: "Layanan pelanggan", icon: MessageCircle },
  { id: "anggota", label: "Anggota", icon: UserPlus },
];

export function ProjectWorkspace() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { projects, update, setProjects } = useProjects();
  const [tab, setTab] = useState<Tab>("ringkasan");
  const project = projects.find((p) => p.id === id);

  if (!project) {
    return (
      <PageContainer>
        <div className="grid min-h-[50vh] place-items-center text-center">
          <div>
            <div className="text-[18px] text-white">Proyek tidak ditemukan</div>
            <Link href="/app/proyek" className="btn-ghost btn-sm mt-4">
              Kembali ke daftar proyek
            </Link>
          </div>
        </div>
      </PageContainer>
    );
  }

  const set = (fn: (p: Project) => Project) => update(project.id, fn);
  const progress = progressOf(project);

  return (
    <PageContainer>
      <Link href="/app/proyek" className="mb-5 inline-flex items-center gap-1.5 text-[13px] text-muted hover:text-white">
        <ArrowLeft className="size-4" /> Semua proyek
      </Link>

      {/* Kepala proyek */}
      <div className="panel panel-glow grid gap-6 rounded-3xl p-6 md:grid-cols-[1fr_auto] md:p-8">
        <div className="flex items-start gap-4">
          <div className="size-14 shrink-0 rounded-2xl" style={{ background: project.color }} />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[24px] font-normal tracking-[-0.01em] text-white md:text-[30px]">{project.name}</h2>
              <StatusChip status={project.status} />
            </div>
            <p className="mt-1.5 max-w-2xl text-[14.5px] leading-relaxed text-muted">{project.description}</p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-[12.5px] text-muted">
              <span>{project.category}</span>
              <span className="flex items-center gap-1.5">
                <CalendarDays className="size-3.5" /> Tenggat {formatDate(project.dueDate)}
              </span>
              <span>Dibuat {formatDate(project.createdAt)}</span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-5">
          <ProgressRing value={progress} />
          <select
            value={project.status}
            onChange={(e) => set((p) => ({ ...p, status: e.target.value as Project["status"] }))}
            className="input !h-9 !w-36 !text-[13px]"
            aria-label="Status proyek"
          >
            <option>Berjalan</option>
            <option>Ditunda</option>
            <option>Selesai</option>
          </select>
        </div>
      </div>

      {/* Tab */}
      <div className="mt-6 flex gap-1 overflow-x-auto border-b border-white/[0.07]">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "flex shrink-0 items-center gap-2 border-b-2 px-4 py-3 text-[14px] transition",
              tab === t.id ? "border-white text-white" : "border-transparent text-muted hover:text-soft",
            )}
          >
            <t.icon className="size-4" strokeWidth={1.6} /> {t.label}
          </button>
        ))}
      </div>

      <div className="pt-6">
        {tab === "ringkasan" && <Overview project={project} goTo={setTab} />}
        {tab === "tugas" && <Tasks project={project} set={set} />}
        {tab === "tim" && <Team project={project} set={set} />}
        {tab === "artefak" && <Artifacts project={project} set={set} />}
        {tab === "cs" && <CustomerService project={project} set={set} />}
        {tab === "anggota" && <Members project={project} set={set} />}
      </div>

      <div className="mt-12 border-t border-white/[0.06] pt-6">
        <button
          onClick={() => {
            if (window.confirm(`Hapus proyek "${project.name}"? Tindakan ini tidak bisa dibatalkan.`)) {
              setProjects((list) => list.filter((p) => p.id !== project.id));
              router.push("/app/proyek");
            }
          }}
          className="flex items-center gap-1.5 text-[13px] text-red-300/80 hover:text-red-300"
        >
          <Trash2 className="size-3.5" /> Hapus proyek
        </button>
      </div>
    </PageContainer>
  );
}

function ProgressRing({ value }: { value: number }) {
  return (
    <div className="relative size-20">
      <svg viewBox="0 0 36 36" className="size-full -rotate-90">
        <circle cx="18" cy="18" r="15.5" fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth="3" />
        <circle cx="18" cy="18" r="15.5" fill="none" stroke="url(#pr)" strokeWidth="3" strokeDasharray={`${value} 100`} pathLength={100} strokeLinecap="round" />
        <defs>
          <linearGradient id="pr">
            <stop offset="0" stopColor="#ff8a1f" />
            <stop offset="1" stopColor="#3b6dff" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="text-[17px] leading-none text-white">{value}%</div>
          <div className="mt-0.5 text-[10px] text-muted">selesai</div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Ringkasan ---------------- */

function Overview({ project, goTo }: { project: Project; goTo: (t: Tab) => void }) {
  const count = (s: TaskStatus) => project.tasks.filter((t) => t.status === s).length;
  const stats = [
    { label: "Antre", value: count("antre") },
    { label: "Dikerjakan", value: count("proses") },
    { label: "Selesai", value: count("selesai") },
    { label: "Artefak", value: project.artifacts.length },
  ];
  return (
    <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <div className="text-[26px] leading-none text-white">{s.value}</div>
              <div className="mt-1.5 text-[12.5px] text-muted">{s.label}</div>
            </div>
          ))}
        </div>
        <Card title="Tugas terbaru" action={{ label: "Kelola", onClick: () => goTo("tugas") }}>
          {project.tasks.length === 0 ? (
            <Empty text="Belum ada tugas." />
          ) : (
            <ul className="divide-y divide-white/[0.05]">
              {project.tasks.slice(-5).reverse().map((t) => {
                const a = t.agentId ? getAgent(t.agentId) : undefined;
                return (
                  <li key={t.id} className="flex items-center gap-3 py-3">
                    <span
                      className={cn(
                        "size-2 shrink-0 rounded-full",
                        t.status === "selesai" ? "bg-emerald-400" : t.status === "proses" ? "bg-amber" : "bg-white/30",
                      )}
                    />
                    <span className="flex-1 truncate text-[14px] text-soft">{t.title}</span>
                    {a && <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="sm" />}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>
      <div className="space-y-5">
        <Card title="Tim di proyek ini" action={{ label: "Rekrut", onClick: () => goTo("tim") }}>
          {project.hired.length === 0 ? (
            <Empty text="Belum ada anggota tim AI." />
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {project.hired.map((id) => {
                const a = getAgent(id);
                if (!a) return null;
                return (
                  <Link key={id} href={`/app/tim/${id}`} className="flex items-center gap-2.5 rounded-xl p-2 hover:bg-white/[0.04]">
                    <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="sm" />
                    <div className="min-w-0">
                      <div className="truncate text-[13px] text-white">{a.name}</div>
                      <div className="truncate text-[11.5px] text-muted">{a.role}</div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </Card>
        <Card title="Layanan pelanggan" action={{ label: "Atur", onClick: () => goTo("cs") }}>
          <div className="flex flex-wrap gap-2">
            {project.cs.channels.map((c) => (
              <span
                key={c.id}
                className={cn("rounded-lg border px-2.5 py-1 text-[12.5px]", c.active ? "border-emerald-400/30 text-emerald-300" : "border-white/10 text-muted")}
              >
                {CHANNEL_LABEL[c.id]} · {c.active ? "aktif" : "mati"}
              </span>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

function Card({ title, action, children }: { title: string; action?: { label: string; onClick: () => void }; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-white/[0.07] bg-[#05070b] p-5">
      <div className="mb-3 flex items-center justify-between">
        <h4 className="text-[15px] text-white">{title}</h4>
        {action && (
          <button onClick={action.onClick} className="flex items-center gap-1 text-[12.5px] text-sky hover:underline">
            {action.label} <ArrowRight className="size-3.5" />
          </button>
        )}
      </div>
      {children}
    </div>
  );
}

function Empty({ text }: { text: string }) {
  return <div className="rounded-xl border border-dashed border-white/10 py-6 text-center text-[13px] text-muted">{text}</div>;
}

/* ---------------- Tugas (kanban) ---------------- */

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: "antre", label: "Antre" },
  { id: "proses", label: "Dikerjakan" },
  { id: "selesai", label: "Selesai" },
];

function Tasks({ project, set }: { project: Project; set: (fn: (p: Project) => Project) => void }) {
  const [title, setTitle] = useState("");
  const [agentId, setAgentId] = useState(project.hired[0] ?? "");
  const order: TaskStatus[] = ["antre", "proses", "selesai"];

  const move = (id: string, dir: -1 | 1) =>
    set((p) => ({
      ...p,
      tasks: p.tasks.map((t) => {
        if (t.id !== id) return t;
        const i = Math.min(2, Math.max(0, order.indexOf(t.status) + dir));
        return { ...t, status: order[i] };
      }),
    }));

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          set((p) => ({ ...p, tasks: [...p.tasks, { id: createId("task"), title: title.trim(), status: "antre", agentId: agentId || undefined }] }));
          setTitle("");
        }}
        className="mb-6 flex flex-col gap-2 sm:flex-row"
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tambah tugas baru..." className="input flex-1" />
        <select value={agentId} onChange={(e) => setAgentId(e.target.value)} className="input sm:w-52" aria-label="Penanggung jawab">
          <option value="">Belum ditugaskan</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {a.role}
            </option>
          ))}
        </select>
        <button type="submit" disabled={!title.trim()} className="btn-light">
          <Plus className="size-4" /> Tambah
        </button>
      </form>

      <div className="grid gap-4 md:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = project.tasks.filter((t) => t.status === col.id);
          return (
            <div key={col.id} className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-3">
              <div className="mb-3 flex items-center justify-between px-1.5">
                <span className="text-[13.5px] text-white">{col.label}</span>
                <span className="rounded-md bg-white/[0.06] px-1.5 text-[12px] text-muted">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((t) => {
                  const a = t.agentId ? getAgent(t.agentId) : undefined;
                  return (
                    <div key={t.id} className="group rounded-xl border border-white/[0.08] bg-[#0a0d13] p-3">
                      <div className="text-[13.5px] leading-snug text-white">{t.title}</div>
                      <div className="mt-3 flex items-center gap-2">
                        {a ? (
                          <Link href={`/app/tim/${a.id}`} className="flex items-center gap-1.5 text-[11.5px] text-muted hover:text-white">
                            <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="sm" className="!size-6" />
                            {a.name}
                          </Link>
                        ) : (
                          <span className="text-[11.5px] text-muted">Belum ditugaskan</span>
                        )}
                        <div className="ml-auto flex gap-1">
                          {col.id !== "antre" && (
                            <IconBtn label="Mundurkan" onClick={() => move(t.id, -1)}>
                              <ArrowLeft className="size-3.5" />
                            </IconBtn>
                          )}
                          {col.id !== "selesai" && (
                            <IconBtn label="Majukan" onClick={() => move(t.id, 1)}>
                              {col.id === "proses" ? <Check className="size-3.5" /> : <ArrowRight className="size-3.5" />}
                            </IconBtn>
                          )}
                          <IconBtn label="Hapus tugas" onClick={() => set((p) => ({ ...p, tasks: p.tasks.filter((x) => x.id !== t.id) }))}>
                            <Trash2 className="size-3.5" />
                          </IconBtn>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {items.length === 0 && <div className="py-6 text-center text-[12.5px] text-muted/70">Kosong</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function IconBtn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="grid size-7 place-items-center rounded-md text-muted hover:bg-white/10 hover:text-white">
      {children}
    </button>
  );
}

/* ---------------- Tim ---------------- */

function Team({ project, set }: { project: Project; set: (fn: (p: Project) => Project) => void }) {
  const hired = agents.filter((a) => project.hired.includes(a.id));
  const available = agents.filter((a) => !project.hired.includes(a.id));
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div>
        <h4 className="mb-3 text-[15px] text-white">Di proyek ini ({hired.length})</h4>
        <div className="space-y-2">
          {hired.length === 0 && <Empty text="Rekrut anggota dari daftar di sebelah." />}
          {hired.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-[#05070b] p-3">
              <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-[14px] text-white">{a.name}</div>
                <div className="truncate text-[12px] text-muted">{a.role}</div>
              </div>
              <Link href={`/app/tim/${a.id}`} className="btn-ghost btn-sm !h-8">
                Chat
              </Link>
              <button
                onClick={() => set((p) => ({ ...p, hired: p.hired.filter((x) => x !== a.id) }))}
                className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white"
                aria-label={`Keluarkan ${a.name}`}
                title="Keluarkan dari proyek"
              >
                <Trash2 className="size-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
      <div>
        <h4 className="mb-3 text-[15px] text-white">Tersedia untuk direkrut</h4>
        <div className="space-y-2">
          {available.map((a) => (
            <div key={a.id} className="flex items-center gap-3 rounded-2xl border border-white/[0.05] p-3">
              <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="md" />
              <div className="min-w-0 flex-1">
                <div className="text-[14px] text-white">{a.name}</div>
                <div className="truncate text-[12px] text-muted">{a.role}</div>
              </div>
              <button onClick={() => set((p) => ({ ...p, hired: [...p.hired, a.id] }))} className="btn-light btn-sm !h-8">
                <Plus className="size-3.5" /> Rekrut
              </button>
            </div>
          ))}
          {available.length === 0 && <Empty text="Semua anggota sudah direkrut." />}
        </div>
      </div>
    </div>
  );
}

/* ---------------- Artefak ---------------- */

const KIND_ICON: Record<Artifact["kind"], LucideIcon> = { Halaman: Globe, Dokumen: FileText, Slide: Presentation };

function Artifacts({ project, set }: { project: Project; set: (fn: (p: Project) => Project) => void }) {
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<Artifact["kind"]>("Halaman");
  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          set((p) => ({ ...p, artifacts: [...p.artifacts, { id: createId("art"), title: title.trim(), kind, published: false }] }));
          setTitle("");
        }}
        className="mb-6 flex flex-col gap-2 sm:flex-row"
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Judul artefak, misalnya 'Landing page promo'" className="input flex-1" />
        <select value={kind} onChange={(e) => setKind(e.target.value as Artifact["kind"])} className="input sm:w-40" aria-label="Jenis">
          <option>Halaman</option>
          <option>Dokumen</option>
          <option>Slide</option>
        </select>
        <button type="submit" disabled={!title.trim()} className="btn-light">
          <Plus className="size-4" /> Tambah
        </button>
      </form>
      {project.artifacts.length === 0 ? (
        <Empty text="Halaman, dokumen, dan slide hasil kerja tim akan muncul di sini." />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {project.artifacts.map((a) => {
            const Icon = KIND_ICON[a.kind];
            return (
              <div key={a.id} className="rounded-2xl border border-white/[0.07] bg-[#05070b] p-4">
                <div className="flex items-start gap-3">
                  <div className="grid size-10 place-items-center rounded-xl bg-white/[0.05]">
                    <Icon className="size-[18px] text-soft" strokeWidth={1.6} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px] text-white">{a.title}</div>
                    <div className="text-[12px] text-muted">{a.kind}</div>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <button
                    onClick={() => set((p) => ({ ...p, artifacts: p.artifacts.map((x) => (x.id === a.id ? { ...x, published: !x.published } : x)) }))}
                    className={cn(
                      "rounded-md px-2 py-1 text-[12px]",
                      a.published ? "bg-emerald-400/15 text-emerald-300" : "bg-white/[0.06] text-muted hover:text-white",
                    )}
                  >
                    {a.published ? "Terbit" : "Draf · terbitkan"}
                  </button>
                  <IconBtn label="Hapus artefak" onClick={() => set((p) => ({ ...p, artifacts: p.artifacts.filter((x) => x.id !== a.id) }))}>
                    <Trash2 className="size-3.5" />
                  </IconBtn>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------------- Layanan pelanggan ---------------- */

const CHANNEL_LABEL = { whatsapp: "WhatsApp", telegram: "Telegram", web: "Chat di website" } as const;

function CustomerService({ project, set }: { project: Project; set: (fn: (p: Project) => Project) => void }) {
  const [preview, setPreview] = useState("");
  const responder = getAgent(project.cs.agentId) ?? agents[0];
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5">
        <div>
          <h4 className="text-[15px] text-white">Kanal</h4>
          <p className="mt-1 text-[13px] text-muted">Pilih tempat agen membalas chat pelanggan secara otomatis.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {project.cs.channels.map((c) => (
              <button
                key={c.id}
                onClick={() =>
                  set((p) => ({ ...p, cs: { ...p.cs, channels: p.cs.channels.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)) } }))
                }
                className={cn(
                  "flex items-center justify-between rounded-2xl border p-4 text-left transition",
                  c.active ? "border-emerald-400/40 bg-emerald-400/[0.06]" : "border-white/10 hover:border-white/25",
                )}
              >
                <span className="text-[14px] text-white">{CHANNEL_LABEL[c.id]}</span>
                <span className={cn("relative h-5 w-9 rounded-full transition", c.active ? "bg-emerald-400" : "bg-white/15")}>
                  <span className={cn("absolute top-0.5 size-4 rounded-full bg-white transition-all", c.active ? "left-[18px]" : "left-0.5")} />
                </span>
              </button>
            ))}
          </div>
        </div>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-soft">Agen penjawab</span>
          <select
            value={project.cs.agentId}
            onChange={(e) => set((p) => ({ ...p, cs: { ...p.cs, agentId: e.target.value } }))}
            className="input"
          >
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.role}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1.5 block text-[13px] text-soft">Pesan sambutan</span>
          <textarea
            value={project.cs.greeting}
            onChange={(e) => set((p) => ({ ...p, cs: { ...p.cs, greeting: e.target.value } }))}
            className="input"
          />
        </label>
        <p className="text-[12.5px] text-muted">
          Versi demo: menyambungkan nomor WhatsApp Business atau bot Telegram sungguhan membutuhkan token dari masing-masing
          layanan di halaman Integrasi.
        </p>
      </div>

      {/* Pratinjau chat */}
      <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#0a0d13]">
        <div className="flex items-center gap-3 border-b border-white/[0.06] p-4">
          <AgentAvatar name={responder.name} colors={responder.colors} src={responder.avatar} size="sm" />
          <div>
            <div className="text-[14px] text-white">{project.name}</div>
            <div className="text-[11.5px] text-emerald-300">dibalas oleh {responder.name}</div>
          </div>
        </div>
        <div className="space-y-3 p-4">
          <div className="max-w-[85%] rounded-2xl rounded-tl-md bg-white/[0.07] px-3.5 py-2.5 text-[13.5px] text-white">{project.cs.greeting}</div>
          {preview && (
            <div className="ml-auto max-w-[85%] rounded-2xl rounded-tr-md bg-azure/80 px-3.5 py-2.5 text-[13.5px] text-white">{preview}</div>
          )}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const input = (e.currentTarget.elements.namedItem("msg") as HTMLInputElement | null)?.value ?? "";
            setPreview(input);
          }}
          className="flex gap-2 border-t border-white/[0.06] p-3"
        >
          <input name="msg" placeholder="Coba kirim pesan sebagai pelanggan..." className="input !h-10 flex-1 !text-[13.5px]" />
          <button className="grid size-10 place-items-center rounded-xl bg-white text-black" aria-label="Kirim">
            <Send className="size-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

/* ---------------- Anggota ---------------- */

function Members({ project, set }: { project: Project; set: (fn: (p: Project) => Project) => void }) {
  const [user] = usePersistentState<User | null>(KEYS.user, NO_USER);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<"Editor" | "Pengamat">("Editor");
  const owner = { email: user?.email ?? "kamu@bisnis.id", name: user?.name ?? "Kamu", role: "Pemilik" as const };
  const list = [owner, ...project.members];
  return (
    <div className="max-w-2xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const v = email.trim().toLowerCase();
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || list.some((m) => m.email === v)) return;
          set((p) => ({ ...p, members: [...p.members, { email: v, name: v.split("@")[0], role }] }));
          setEmail("");
        }}
        className="mb-6 flex flex-col gap-2 sm:flex-row"
      >
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email rekan kerja" className="input flex-1" />
        <select value={role} onChange={(e) => setRole(e.target.value as typeof role)} className="input sm:w-36" aria-label="Peran">
          <option>Editor</option>
          <option>Pengamat</option>
        </select>
        <button type="submit" className="btn-light">
          <UserPlus className="size-4" /> Undang
        </button>
      </form>
      <ul className="divide-y divide-white/[0.06] rounded-2xl border border-white/[0.07]">
        {list.map((m) => (
          <li key={m.email} className="flex items-center gap-3 p-4">
            <div className="grid size-9 place-items-center rounded-full bg-[linear-gradient(135deg,#ff8a1f,#3b6dff)] text-[13px] uppercase">{m.name[0]}</div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-[14px] text-white">{m.name}</div>
              <div className="truncate text-[12px] text-muted">{m.email}</div>
            </div>
            <span className="text-[12.5px] text-soft">{m.role}</span>
            {m.role !== "Pemilik" && (
              <IconBtn label="Hapus anggota" onClick={() => set((p) => ({ ...p, members: p.members.filter((x) => x.email !== m.email) }))}>
                <Trash2 className="size-3.5" />
              </IconBtn>
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[12.5px] text-muted">Versi demo: undangan belum dikirim lewat email.</p>
    </div>
  );
}
