"use client";

import { useEffect, useState } from "react";
import { Bot, Code2, Download, Eye, FileSpreadsheet, FileText, Film, Globe, ImageIcon, Loader2, Music, Presentation, Trash2, X, type LucideIcon } from "lucide-react";
import { ArtifactPanel, type PanelState } from "@/components/chat/artifact-panel";
import { getAgent } from "@/lib/data";
import type { Project, ProjectResult, ResultKind } from "@/lib/projects";
import { refreshProjects } from "@/lib/use-projects";
import { cn } from "@/lib/utils";

const KIND: Record<ResultKind, { label: string; icon: LucideIcon }> = {
  html: { label: "Halaman", icon: Globe },
  dokumen: { label: "Dokumen", icon: FileText },
  data: { label: "Data", icon: FileSpreadsheet },
  gambar: { label: "Gambar", icon: ImageIcon },
  video: { label: "Video", icon: Film },
  audio: { label: "Audio", icon: Music },
  kode: { label: "Kode", icon: Code2 },
  slide: { label: "Slide", icon: Presentation },
  lainnya: { label: "File", icon: FileText },
};

const fileUrl = (projectId: string, r: ProjectResult, download = false) =>
  `/api/projects/${encodeURIComponent(projectId)}/results/${encodeURIComponent(r.id)}${download ? "?download" : ""}`;

function sizeLabel(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

function when(iso: string) {
  return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Jakarta" }).format(new Date(iso));
}

/** Bisa dipratinjau langsung di dashboard? */
const previewable = (r: ProjectResult) =>
  r.kind === "html" || r.kind === "gambar" || r.kind === "video" || r.kind === "audio" || /pdf|markdown|text\/plain|csv|json|svg/.test(r.mime);

type Preview = { result: ProjectResult; panel?: PanelState };

export function ProjectResults({ project, storage }: { project: Project; storage: "loading" | "server" | "local" }) {
  const [filter, setFilter] = useState<ResultKind | "semua">("semua");
  const [preview, setPreview] = useState<Preview | null>(null);
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const results = project.results ?? [];
  const kinds = Array.from(new Set(results.map((r) => r.kind)));
  const shown = filter === "semua" ? results : results.filter((r) => r.kind === filter);

  async function open(r: ProjectResult) {
    if (r.kind === "gambar" || r.kind === "video" || r.kind === "audio" || r.mime.includes("pdf")) {
      setPreview({ result: r });
      return;
    }
    setLoadingId(r.id);
    try {
      const text = await (await fetch(fileUrl(project.id, r), { cache: "no-store" })).text();
      const panel: PanelState =
        r.kind === "html" || r.mime.includes("svg")
          ? { kind: "artifact", artifact: { kind: r.mime.includes("svg") ? "svg" : "html", title: r.title, code: text } }
          : { kind: "doc", text: r.mime.includes("markdown") || r.fileName.endsWith(".md") ? text : `# ${r.title}\n\n\`\`\`\n${text}\n\`\`\``, title: r.title };
      setPreview({ result: r, panel });
    } finally {
      setLoadingId(null);
    }
  }

  async function togglePublish(r: ProjectResult) {
    const publish = !r.published;
    if (publish && !window.confirm(`Publikasikan "${r.title}"? Siapa pun yang punya link bisa membukanya.`)) return;
    await fetch(`/api/projects/${encodeURIComponent(project.id)}/results/${encodeURIComponent(r.id)}/publish`, { method: publish ? "POST" : "DELETE" });
    await refreshProjects();
  }

  async function remove(r: ProjectResult) {
    if (!window.confirm(`Hapus "${r.title}" dari proyek? File akan dihapus permanen.`)) return;
    await fetch(fileUrl(project.id, r), { method: "DELETE" });
    await refreshProjects();
  }

  if (storage !== "server") {
    return (
      <div className="rounded-2xl border border-amber/30 bg-amber/10 p-5 text-[14px] leading-relaxed text-soft">
        <p className="text-white">{storage === "loading" ? "Memuat hasil proyek..." : "Folder hasil proyek belum aktif."}</p>
        {storage === "local" && (
          <p className="mt-1">
            Hubungkan Vercel Blob (Vercel → Storage → Create → Blob → hubungkan ke project → deploy ulang). Setelah itu hasil dari chat Jorgtech dan dari
            Claude/AI lain lewat MCP tersimpan di folder proyek ini dan bisa dipantau dari perangkat mana pun.
          </p>
        )}
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[13.5px] text-muted">
          Hasil dari chat Jorgtech dan dari Claude/AI lain (lewat MCP, tool <code className="text-sky">jorgtech_save_result</code>) masuk ke sini. Diperbarui otomatis.
          <QuotaLine />
        </p>
        {kinds.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {(["semua", ...kinds] as const).map((k) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={cn(
                  "rounded-full border px-3 py-1 text-[12.5px] transition",
                  filter === k ? "border-amber/60 bg-amber/15 text-amber" : "border-white/10 text-soft hover:text-white",
                )}
              >
                {k === "semua" ? `Semua ${results.length}` : KIND[k].label}
              </button>
            ))}
          </div>
        )}
      </div>

      {shown.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-white/15 p-8 text-center text-[14px] text-muted">
          Belum ada hasil. Dari chat agen, klik <b className="text-soft">Simpan ke proyek</b> pada hasil; dari Claude, minta agen menyimpan hasil ke proyek
          &quot;{project.name}&quot;.
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {shown.map((r) => {
            const K = KIND[r.kind] ?? KIND.lainnya;
            const agent = r.agentId ? getAgent(r.agentId) : undefined;
            return (
              <li key={r.id} className="flex gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/[0.05] text-soft">
                  <K.icon className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[14.5px] text-white" title={r.title}>
                    {r.title}
                  </div>
                  <div className="mt-0.5 truncate text-[12px] text-muted">
                    {r.fileName} · {sizeLabel(r.size)} · {when(r.createdAt)}
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                    <span className={cn("rounded-md px-1.5 py-0.5", r.source === "mcp" ? "bg-azure/20 text-sky" : "bg-white/[0.06] text-soft")}>
                      {r.source === "mcp" ? "Jalur MCP (Claude/AI lain)" : "Jalur aplikasi"}
                    </span>
                    {agent && (
                      <span className="flex items-center gap-1 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-soft">
                        <Bot className="size-3" /> {agent.name}
                      </span>
                    )}
                  </div>
                  {r.summary && <p className="mt-1.5 line-clamp-2 text-[12.5px] text-muted">{r.summary}</p>}
                  {r.qaNotes && (
                    <p className="mt-1.5 line-clamp-3 rounded-lg bg-emerald-400/[0.07] px-2 py-1 text-[12px] text-emerald-200/90" title={r.qaNotes}>
                      QA: {r.qaNotes}
                    </p>
                  )}
                  {r.published && (
                    <a href={`/p/${r.published.slug}`} target="_blank" rel="noreferrer" className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-sky hover:underline">
                      <Globe className="size-3" /> Publik: /p/{r.published.slug}
                    </a>
                  )}
                  <div className="mt-2.5 flex gap-1">
                    {previewable(r) && (
                      <button onClick={() => void open(r)} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-soft hover:bg-white/5 hover:text-white">
                        {loadingId === r.id ? <Loader2 className="size-3.5 animate-spin" /> : <Eye className="size-3.5" />} Pratinjau
                      </button>
                    )}
                    <a href={fileUrl(project.id, r, true)} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-soft hover:bg-white/5 hover:text-white">
                      <Download className="size-3.5" /> Unduh
                    </a>
                    {r.kind === "html" && (
                      <button onClick={() => void togglePublish(r)} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-soft hover:bg-white/5 hover:text-white">
                        <Globe className="size-3.5" /> {r.published ? "Cabut publikasi" : "Publikasikan"}
                      </button>
                    )}
                    <button onClick={() => void remove(r)} className="ml-auto flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] text-muted hover:bg-red-400/10 hover:text-red-200" aria-label="Hapus hasil">
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {preview && (
        <div className="fixed inset-0 z-[90] flex bg-black/70 backdrop-blur-sm" onClick={() => setPreview(null)}>
          <div className="ml-auto flex h-full w-full max-w-[1100px] flex-col bg-[#05070b]" onClick={(e) => e.stopPropagation()}>
            {preview.panel ? (
              <ArtifactPanel state={preview.panel} onClose={() => setPreview(null)} fill />
            ) : (
              <MediaPreview projectId={project.id} result={preview.result} onClose={() => setPreview(null)} />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function MediaPreview({ projectId, result, onClose }: { projectId: string; result: ProjectResult; onClose: () => void }) {
  const src = fileUrl(projectId, result);
  return (
    <>
      <div className="flex items-center gap-2 border-b border-white/[0.06] px-4 py-3">
        <div className="min-w-0 flex-1 truncate text-[14px] text-white">{result.title}</div>
        <a href={fileUrl(projectId, result, true)} className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12.5px] text-soft hover:bg-white/5 hover:text-white">
          <Download className="size-3.5" /> Unduh
        </a>
        <button onClick={onClose} className="grid size-8 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white" aria-label="Tutup">
          <X className="size-4" />
        </button>
      </div>
      <div className="grid min-h-0 flex-1 place-items-center overflow-auto bg-[#11141b] p-4">
        {result.kind === "gambar" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={result.title} className="max-h-full max-w-full rounded-lg" />
        )}
        {result.kind === "video" && <video src={src} controls className="max-h-full max-w-full rounded-lg" />}
        {result.kind === "audio" && <audio src={src} controls className="w-full max-w-lg" />}
        {result.mime.includes("pdf") && <iframe title={result.title} src={src} className="h-full w-full rounded-lg bg-white" />}
      </div>
    </>
  );
}

/** Pemakaian kuota penyimpanan (semua proyek). */
function QuotaLine() {
  const [q, setQ] = useState<{ used: number; limit: number } | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/projects", { cache: "no-store" })
      .then((r) => r.json() as Promise<{ quota?: { used: number; limit: number } }>)
      .then((d) => alive && d.quota && setQ(d.quota))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  if (!q) return null;
  const pct = Math.min(100, Math.round((q.used / q.limit) * 100));
  return (
    <span className="ml-1 whitespace-nowrap text-muted">
      · Penyimpanan {sizeLabel(q.used)} dari {sizeLabel(q.limit)} ({pct}%)
    </span>
  );
}
