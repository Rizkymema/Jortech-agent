"use client";

import { createPortal } from "react-dom";
import Link from "next/link";
import { useState } from "react";
import { Check, FolderPlus, Loader2, X } from "lucide-react";
import type { Project } from "@/lib/projects";
import { refreshProjects, useProjects } from "@/lib/use-projects";
import { cn } from "@/lib/utils";

export type SavePayload = { title: string; fileName: string; content: string; mimeType?: string; agentId?: string; summary?: string };

/** Tombol "Simpan ke proyek": pilih proyek (atau buat baru), lalu hasil tersimpan di folder proyek di server. */
export function SaveToProject({ payload, compact, className }: { payload: () => SavePayload; compact?: boolean; className?: string }) {
  const { projects, storage } = useProjects();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [saved, setSaved] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");

  async function save(projectId: string) {
    setBusy(projectId);
    setError(null);
    try {
      const res = await fetch(`/api/projects/${encodeURIComponent(projectId)}/results`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload()),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; project?: Project };
      if (!res.ok) throw new Error(data.error ?? "Gagal menyimpan.");
      setSaved(data.project ?? null);
      void refreshProjects();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  }

  async function createAndSave() {
    const name = newName.trim();
    if (!name) return;
    setBusy("baru");
    setError(null);
    try {
      const res = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
      const data = (await res.json().catch(() => ({}))) as { error?: string; project?: Project };
      if (!res.ok || !data.project) throw new Error(data.error ?? "Gagal membuat proyek.");
      setNewName("");
      await save(data.project.id);
    } catch (e) {
      setError((e as Error).message);
      setBusy(null);
    }
  }

  return (
    <>
      <button
        onClick={() => {
          setOpen(true);
          setSaved(null);
          setError(null);
        }}
        title="Simpan ke folder proyek"
        className={cn("flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-white/5 hover:text-white", className)}
      >
        <FolderPlus className="size-3.5" /> {compact ? null : "Simpan ke proyek"}
      </button>
      {open &&
        createPortal(
          <div className="fixed inset-0 z-[120] grid place-items-center bg-black/70 p-4 backdrop-blur-sm" onClick={() => setOpen(false)}>
            <div role="dialog" aria-label="Simpan ke proyek" className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0a0d13] p-5" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center justify-between">
                <div className="text-[17px] text-white">Simpan ke proyek</div>
                <button onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white" aria-label="Tutup">
                  <X className="size-4" />
                </button>
              </div>
              <p className="mt-1 truncate text-[13px] text-muted">{payload().fileName}</p>

              {storage !== "server" ? (
                <p className="mt-4 rounded-xl border border-amber/30 bg-amber/10 p-3 text-[13px] text-soft">
                  {storage === "loading" ? "Memuat proyek..." : "Folder proyek di server belum aktif. Hubungkan Vercel Blob di project Vercel, lalu deploy ulang."}
                </p>
              ) : saved ? (
                <div className="mt-4 rounded-xl border border-emerald-400/30 bg-emerald-400/10 p-3 text-[13.5px] text-emerald-200">
                  <Check className="mr-1 inline size-4" /> Tersimpan di <b>{saved.name}</b>.{" "}
                  <Link href={`/app/proyek/${saved.id}`} className="text-sky underline" onClick={() => setOpen(false)}>
                    Buka proyek
                  </Link>
                </div>
              ) : (
                <>
                  <ul className="mt-4 max-h-64 space-y-1 overflow-y-auto">
                    {projects.length === 0 && <li className="text-[13px] text-muted">Belum ada proyek. Buat di bawah.</li>}
                    {projects.map((p) => (
                      <li key={p.id}>
                        <button
                          disabled={busy !== null}
                          onClick={() => void save(p.id)}
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-white/[0.05] disabled:opacity-50"
                        >
                          <span className="size-7 shrink-0 rounded-lg" style={{ background: p.color }} />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] text-white">{p.name}</span>
                            <span className="block text-[11.5px] text-muted">{(p.results ?? []).length} hasil</span>
                          </span>
                          {busy === p.id && <Loader2 className="size-4 animate-spin text-muted" />}
                        </button>
                      </li>
                    ))}
                  </ul>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      void createAndSave();
                    }}
                    className="mt-3 flex gap-2 border-t border-white/[0.06] pt-3"
                  >
                    <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nama proyek baru" className="input flex-1 !h-10" />
                    <button type="submit" disabled={!newName.trim() || busy !== null} className="btn-light btn-sm">
                      {busy === "baru" ? <Loader2 className="size-4 animate-spin" /> : "Buat & simpan"}
                    </button>
                  </form>
                </>
              )}
              {error && <p className="mt-3 text-[13px] text-red-300">{error}</p>}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
