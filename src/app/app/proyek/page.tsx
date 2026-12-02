"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, FolderKanban, Plus, X } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { StatusChip } from "@/components/app/project-ui";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { getAgent } from "@/lib/data";
import { emptyCs, progressOf, PROJECT_CATEGORIES, PROJECT_COLORS, type Project } from "@/lib/projects";
import { useProjects } from "@/lib/use-projects";
import { cn, createId, formatDate } from "@/lib/utils";

export default function ProjectsPage() {
  const router = useRouter();
  const { projects, setProjects } = useProjects();
  const [creating, setCreating] = useState(false);
  const [filter, setFilter] = useState<"Semua" | Project["status"]>("Semua");
  const visible = projects.filter((p) => filter === "Semua" || p.status === filter);

  return (
    <PageContainer>
      <PageHeader
        title="Proyek"
        description="Satu proyek menyatukan tugas, anggota tim AI, artefak, dan layanan pelanggan untuk satu tujuan."
        actions={
          <button onClick={() => setCreating(true)} className="btn-glow btn-sm">
            <Plus className="size-4" /> Proyek baru
          </button>
        }
      />

      <div className="mb-6 flex gap-1 rounded-xl border border-white/10 p-1 sm:w-fit">
        {(["Semua", "Berjalan", "Ditunda", "Selesai"] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={cn("flex-1 rounded-lg px-3.5 py-1.5 text-[13px] sm:flex-none", filter === f ? "bg-white text-black" : "text-soft hover:text-white")}
          >
            {f}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="grid min-h-[300px] place-items-center rounded-3xl border border-dashed border-white/10 text-center">
          <div>
            <FolderKanban className="mx-auto size-8 text-muted" strokeWidth={1.4} />
            <div className="mt-3 text-[15px] text-white">Belum ada proyek</div>
            <button onClick={() => setCreating(true)} className="btn-light btn-sm mt-4">
              Buat proyek pertama
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((p) => {
            const progress = progressOf(p);
            return (
              <Link
                key={p.id}
                href={`/app/proyek/${p.id}`}
                className="group flex flex-col rounded-3xl border border-white/[0.08] bg-[#05070b] p-5 transition hover:-translate-y-0.5 hover:border-white/15"
              >
                <div className="flex items-start gap-3">
                  <div className="size-11 shrink-0 rounded-xl" style={{ background: p.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[16px] text-white">{p.name}</div>
                    <div className="text-[12.5px] text-muted">{p.category}</div>
                  </div>
                  <StatusChip status={p.status} />
                </div>
                <p className="mt-3 line-clamp-2 text-[13.5px] leading-relaxed text-muted">{p.description}</p>
                <div className="mt-5">
                  <div className="mb-1.5 flex justify-between text-[12px]">
                    <span className="text-soft">{p.tasks.length} tugas</span>
                    <span className="text-white">{progress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
                    <div className="h-full rounded-full bg-gradient-to-r from-flare to-azure" style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <div className="mt-5 flex items-center justify-between border-t border-white/[0.06] pt-4">
                  <div className="flex -space-x-2">
                    {p.hired.slice(0, 4).map((id) => {
                      const a = getAgent(id);
                      return a ? <AgentAvatar key={id} name={a.name} colors={a.colors} src={a.avatar} size="sm" className="ring-2 ring-[#05070b]" /> : null;
                    })}
                    {p.hired.length === 0 && <span className="text-[12px] text-muted">Belum ada tim</span>}
                  </div>
                  <span className="flex items-center gap-1.5 text-[12px] text-muted">
                    <CalendarDays className="size-3.5" /> {formatDate(p.dueDate)}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}

      {creating && (
        <CreateProjectDialog
          onClose={() => setCreating(false)}
          onCreate={(p) => {
            setProjects((list) => [p, ...list]);
            router.push(`/app/proyek/${p.id}`);
          }}
        />
      )}
    </PageContainer>
  );
}

function CreateProjectDialog({ onClose, onCreate }: { onClose: () => void; onCreate: (p: Project) => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState(PROJECT_CATEGORIES[0]);
  const [dueDate, setDueDate] = useState("");
  const [color, setColor] = useState(PROJECT_COLORS[0]);

  return (
    <div className="fixed inset-0 z-[95] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={onClose}>
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          onCreate({
            id: createId("proj"),
            name: name.trim(),
            description: description.trim() || "Belum ada deskripsi.",
            category,
            color,
            dueDate: dueDate || new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10),
            status: "Berjalan",
            createdAt: new Date().toISOString(),
            hired: [],
            tasks: [],
            artifacts: [],
            members: [],
            cs: emptyCs(),
          });
        }}
        className="w-full max-w-lg animate-fade-up space-y-4 rounded-3xl border border-white/10 bg-[#0a0d13] p-6"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[19px] text-white">Proyek baru</h3>
          <button type="button" onClick={onClose} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5" aria-label="Tutup">
            <X className="size-4" />
          </button>
        </div>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama proyek" className="input" autoFocus required maxLength={60} />
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Tujuan proyek (opsional)" className="input min-h-[88px]" />
        <div className="grid grid-cols-2 gap-3">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="input" aria-label="Kategori">
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="input [color-scheme:dark]" aria-label="Tenggat" />
        </div>
        <div className="flex gap-2.5">
          {PROJECT_COLORS.map((c) => (
            <button
              type="button"
              key={c}
              onClick={() => setColor(c)}
              className={cn("size-8 rounded-lg", color === c ? "ring-2 ring-white ring-offset-2 ring-offset-[#0a0d13]" : "opacity-70")}
              style={{ background: c }}
              aria-label="Pilih warna"
            />
          ))}
        </div>
        <button type="submit" disabled={!name.trim()} className="btn-glow w-full">
          Buat proyek
        </button>
      </form>
    </div>
  );
}
