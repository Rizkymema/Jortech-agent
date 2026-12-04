"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, Check, FileText, Play, Plus, RotateCcw, Trash2, X } from "lucide-react";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { agents, getAgent } from "@/lib/data";
import { TASK_STATUSES, TASK_STATUS_LABEL, type Project, type ProjectTask, type TaskStatus } from "@/lib/projects";
import { taskRequest } from "@/lib/use-projects";
import { cn, createId } from "@/lib/utils";

type Change = { status?: TaskStatus; note?: string | null };

const byOrder = (a: ProjectTask, b: ProjectTask) =>
  (a.planId ?? "").localeCompare(b.planId ?? "") || (a.order ?? 999) - (b.order ?? 999) || (a.createdAt ?? "").localeCompare(b.createdAt ?? "");

/** Papan tugas proyek: antre → dikerjakan → selesai/gagal. Tugas dari MCP (rencana direktur) muncul otomatis. */
export function ProjectTasks({
  project,
  set,
  storage,
}: {
  project: Project;
  set: (fn: (p: Project) => Project) => void;
  storage: "loading" | "server" | "local";
}) {
  const favorites = agents.filter((a) => project.hired.includes(a.id));
  const others = agents.filter((a) => !project.hired.includes(a.id));
  const [title, setTitle] = useState("");
  const [agentId, setAgentId] = useState(project.hired[0] ?? "");
  const [error, setError] = useState("");
  const onServer = storage === "server";

  async function run(server: () => Promise<string | null>, local: () => void) {
    setError("");
    if (!onServer) return local();
    const err = await server();
    if (err) setError(err);
  }

  const add = () =>
    run(
      () => taskRequest(project.id, "POST", { title: title.trim(), agentId: agentId || undefined }),
      () => {
        const now = new Date().toISOString();
        set((p) => ({ ...p, tasks: [...p.tasks, { id: createId("task"), title: title.trim(), status: "antre", agentId: agentId || undefined, source: "situs", createdAt: now, updatedAt: now }] }));
      },
    ).then(() => setTitle(""));

  const change = (t: ProjectTask, c: Change) =>
    run(
      () => taskRequest(project.id, "PATCH", c, t.id),
      () =>
        set((p) => ({
          ...p,
          tasks: p.tasks.map((x) => {
            if (x.id !== t.id) return x;
            const next: ProjectTask = { ...x, ...(c.status ? { status: c.status } : {}), updatedAt: new Date().toISOString() };
            if (c.note === null) delete next.note;
            return next;
          }),
        })),
    );

  const remove = (t: ProjectTask) =>
    run(
      () => taskRequest(project.id, "DELETE", undefined, t.id),
      () => set((p) => ({ ...p, tasks: p.tasks.filter((x) => x.id !== t.id) })),
    );

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (title.trim()) void add();
        }}
        className="mb-3 flex flex-col gap-2 sm:flex-row"
      >
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Tambah tugas baru..." className="input flex-1" />
        <select value={agentId} onChange={(e) => setAgentId(e.target.value)} className="input sm:w-56" aria-label="Penanggung jawab">
          <option value="">Belum ditugaskan</option>
          {favorites.length > 0 && (
            <optgroup label="Tim favorit">
              {favorites.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} · {a.role}
                </option>
              ))}
            </optgroup>
          )}
          <optgroup label={favorites.length ? "Semua agen" : "Agen"}>
            {others.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name} · {a.role}
              </option>
            ))}
          </optgroup>
        </select>
        <button type="submit" disabled={!title.trim()} className="btn-light">
          <Plus className="size-4" /> Tambah
        </button>
      </form>
      <p className="mb-5 text-[12.5px] text-muted">
        Tugas dari Claude/AI lain (rencana Direktur lewat MCP) muncul di sini otomatis. Hasil yang disimpan dengan <code className="text-soft">tugas_id</code> langsung memindahkan tugas ke Selesai.
      </p>
      {error && <div className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-[13px] text-red-200">{error}</div>}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {TASK_STATUSES.map((status) => {
          const items = project.tasks.filter((t) => t.status === status).sort(byOrder);
          return (
            <div key={status} className="rounded-2xl border border-white/[0.07] bg-white/[0.015] p-3">
              <div className="mb-3 flex items-center justify-between px-1.5">
                <span className={cn("text-[13.5px]", status === "gagal" ? "text-red-300" : "text-white")}>{TASK_STATUS_LABEL[status]}</span>
                <span className="rounded-md bg-white/[0.06] px-1.5 text-[12px] text-muted">{items.length}</span>
              </div>
              <div className="space-y-2">
                {items.map((t) => (
                  <TaskCard key={t.id} task={t} project={project} onChange={(c) => void change(t, c)} onDelete={() => void remove(t)} />
                ))}
                {items.length === 0 && <div className="py-6 text-center text-[12.5px] text-muted/70">Kosong</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TaskCard({ task: t, project, onChange, onDelete }: { task: ProjectTask; project: Project; onChange: (c: Change) => void; onDelete: () => void }) {
  const a = t.agentId ? getAgent(t.agentId) : undefined;
  const result = t.resultId ? (project.results ?? []).find((r) => r.id === t.resultId) : undefined;
  return (
    <div className={cn("group rounded-xl border bg-[#0a0d13] p-3", t.status === "gagal" ? "border-red-400/25" : "border-white/[0.08]")}>
      <div className="flex items-start gap-2">
        <div className="flex-1 text-[13.5px] leading-snug text-white">{t.title}</div>
        {t.source === "mcp" && <span className="shrink-0 rounded-md bg-sky/10 px-1.5 py-0.5 text-[10.5px] text-sky">MCP</span>}
      </div>
      {t.brief && (
        <details className="mt-2 text-[12px] text-muted">
          <summary className="cursor-pointer select-none hover:text-soft">Brief</summary>
          <p className="mt-1 whitespace-pre-wrap leading-relaxed">{t.brief}</p>
        </details>
      )}
      {t.note && <p className={cn("mt-2 text-[12px] leading-relaxed", t.status === "gagal" ? "text-red-200" : "text-soft")}>{t.note}</p>}
      {result && (
        <div className="mt-2 flex items-center gap-1.5 text-[12px] text-emerald-300">
          <FileText className="size-3.5" /> {result.title}
        </div>
      )}
      <div className="mt-3 flex items-center gap-2">
        {a ? (
          <Link href={`/app/tim/${a.id}`} className="flex min-w-0 items-center gap-1.5 text-[11.5px] text-muted hover:text-white">
            <AgentAvatar name={a.name} colors={a.colors} src={a.avatar} size="sm" className="!size-6" />
            <span className="truncate">{a.name}</span>
          </Link>
        ) : (
          <span className="text-[11.5px] text-muted">Belum ditugaskan</span>
        )}
        <div className="ml-auto flex gap-1">
          {t.status === "antre" && (
            <IconBtn label="Mulai kerjakan" onClick={() => onChange({ status: "proses" })}>
              <Play className="size-3.5" />
            </IconBtn>
          )}
          {t.status === "proses" && (
            <>
              <IconBtn label="Kembalikan ke antre" onClick={() => onChange({ status: "antre" })}>
                <ArrowLeft className="size-3.5" />
              </IconBtn>
              <IconBtn label="Tandai gagal" onClick={() => onChange({ status: "gagal" })}>
                <X className="size-3.5" />
              </IconBtn>
              <IconBtn label="Tandai selesai" onClick={() => onChange({ status: "selesai" })}>
                <Check className="size-3.5" />
              </IconBtn>
            </>
          )}
          {t.status === "selesai" && (
            <IconBtn label="Buka lagi" onClick={() => onChange({ status: "proses" })}>
              <ArrowLeft className="size-3.5" />
            </IconBtn>
          )}
          {t.status === "gagal" && (
            <IconBtn label="Ulangi (kembali ke antre)" onClick={() => onChange({ status: "antre", note: null })}>
              <RotateCcw className="size-3.5" />
            </IconBtn>
          )}
          <IconBtn label="Hapus tugas" onClick={onDelete}>
            <Trash2 className="size-3.5" />
          </IconBtn>
        </div>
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
