"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, FolderKanban, Plus } from "lucide-react";
import { useProjects } from "@/lib/use-projects";

/** Tambahkan agen ke salah satu proyek di workspace. */
export function HireToProject({ agentId }: { agentId: string }) {
  const { projects, update } = useProjects();
  const [target, setTarget] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const inProjects = projects.filter((p) => p.hired.includes(agentId));
  const options = projects.filter((p) => !p.hired.includes(agentId));
  const selected = target || options[0]?.id || "";

  return (
    <div className="rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
      <div className="flex items-center gap-2 text-[14px] text-white">
        <FolderKanban className="size-4" /> Masukkan ke proyek
      </div>
      {projects.length === 0 ? (
        <Link href="/app/proyek" className="btn-light btn-sm mt-3 w-full">
          Buat proyek dulu
        </Link>
      ) : options.length === 0 ? (
        <p className="mt-2 text-[12.5px] text-muted">Sudah ada di semua proyekmu.</p>
      ) : (
        <div className="mt-3 flex gap-2">
          <select value={selected} onChange={(e) => setTarget(e.target.value)} className="input !h-9 flex-1 !text-[13px]" aria-label="Pilih proyek">
            {options.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <button
            onClick={() => {
              if (!selected) return;
              update(selected, (p) => ({ ...p, hired: [...p.hired, agentId] }));
              setDone(projects.find((p) => p.id === selected)?.name ?? null);
              setTarget("");
            }}
            className="btn-light btn-sm !h-9"
          >
            <Plus className="size-3.5" /> Tambah
          </button>
        </div>
      )}
      {done && (
        <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-emerald-300">
          <Check className="size-3.5" /> Masuk ke {done}
        </p>
      )}
      {inProjects.length > 0 && (
        <div className="mt-3 border-t border-white/[0.06] pt-3">
          <div className="text-[11.5px] text-muted">Sudah bekerja di</div>
          <ul className="mt-1.5 space-y-1">
            {inProjects.map((p) => (
              <li key={p.id}>
                <Link href={`/app/proyek/${p.id}`} className="flex items-center gap-2 text-[13px] text-soft hover:text-white">
                  <span className="size-3 rounded" style={{ background: p.color }} /> {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
