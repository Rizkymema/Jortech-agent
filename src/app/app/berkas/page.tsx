"use client";

import { useMemo, useRef, useState } from "react";
import {
  File,
  FileArchive,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Search,
  Trash2,
  UploadCloud,
  type LucideIcon,
} from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { KEYS, usePersistentState } from "@/lib/store";
import { SEED_FILES, type DriveFile, type DriveKind } from "@/lib/drive";
import { useProjects } from "@/lib/use-projects";
import { cn, createId, formatBytes, formatDate } from "@/lib/utils";

type Kind = DriveKind;

const QUOTA = 5 * 1024 ** 3;
const PREVIEW_LIMIT = 350 * 1024;
const SEED = SEED_FILES;

const FOLDERS: { id: "semua" | Kind; label: string; icon: LucideIcon }[] = [
  { id: "semua", label: "Semua file", icon: FolderOpen },
  { id: "dokumen", label: "Dokumen", icon: FileText },
  { id: "gambar", label: "Gambar", icon: FileImage },
  { id: "video", label: "Video", icon: FileVideo },
  { id: "audio", label: "Audio", icon: FileAudio },
  { id: "lainnya", label: "Lainnya", icon: FileArchive },
];

function kindOf(mime: string, name: string): Kind {
  if (mime.startsWith("image/")) return "gambar";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (/pdf|word|sheet|excel|presentation|text|csv|json/.test(mime) || /\.(pdf|docx?|xlsx?|pptx?|txt|csv|md)$/i.test(name))
    return "dokumen";
  return "lainnya";
}

const ICONS: Record<Kind, LucideIcon> = {
  dokumen: FileText,
  gambar: FileImage,
  video: FileVideo,
  audio: FileAudio,
  lainnya: File,
};

const TINT: Record<Kind, string> = {
  dokumen: "#7da4ff",
  gambar: "#ff6fb5",
  video: "#3bd4ff",
  audio: "#34d399",
  lainnya: "#9ba9c4",
};

export default function DrivePage() {
  const [files, setFiles] = usePersistentState<DriveFile[]>(KEYS.drive, SEED);
  const [folder, setFolder] = useState<(typeof FOLDERS)[number]["id"]>("semua");
  const [projectFolder, setProjectFolder] = useState<string | null>(null);
  const { projects } = useProjects();
  const [query, setQuery] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [sort, setSort] = useState<"terbaru" | "nama" | "ukuran">("terbaru");
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const used = files.reduce((s, f) => s + f.size, 0);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = files.filter(
      (f) =>
        (folder === "semua" || f.kind === folder) &&
        (!projectFolder || f.projectId === projectFolder) &&
        (!q || f.name.toLowerCase().includes(q)),
    );
    return [...list].sort((a, b) =>
      sort === "nama" ? a.name.localeCompare(b.name) : sort === "ukuran" ? b.size - a.size : b.createdAt.localeCompare(a.createdAt),
    );
  }, [files, folder, projectFolder, query, sort]);

  async function addFiles(list: FileList | null) {
    if (!list?.length) return;
    const added: DriveFile[] = [];
    for (const f of Array.from(list)) {
      const kind = kindOf(f.type, f.name);
      let preview: string | undefined;
      if (kind === "gambar" && f.size <= PREVIEW_LIMIT) {
        preview = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => resolve("");
          reader.readAsDataURL(f);
        });
      }
      added.push({
        id: createId("file"),
        name: f.name,
        size: f.size,
        kind,
        mime: f.type || "application/octet-stream",
        createdAt: new Date().toISOString(),
        projectId: projectFolder ?? undefined,
        preview: preview || undefined,
      });
    }
    setFiles((prev) => [...added, ...prev]);
    setNotice(`${added.length} file ditambahkan.`);
    window.setTimeout(() => setNotice(null), 2500);
  }

  function rename(file: DriveFile) {
    const name = window.prompt("Nama baru", file.name)?.trim();
    if (name) setFiles((prev) => prev.map((f) => (f.id === file.id ? { ...f, name } : f)));
  }

  function remove(file: DriveFile) {
    if (window.confirm(`Hapus "${file.name}" dari Drive?`)) setFiles((prev) => prev.filter((f) => f.id !== file.id));
  }

  return (
    <PageContainer>
      <PageHeader
        title="AI Drive"
        description="Simpan dokumen, gambar, dan video bisnis supaya bisa dipakai agen AI sebagai konteks."
        actions={
          <button onClick={() => inputRef.current?.click()} className="btn-glow btn-sm">
            <UploadCloud className="size-4" /> Unggah file
          </button>
        }
      />
      <input
        ref={inputRef}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => {
          void addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="grid gap-6 lg:grid-cols-[230px_1fr]">
        <aside className="space-y-5">
          <ul className="flex gap-1 overflow-x-auto lg:flex-col">
            {FOLDERS.map((f) => {
              const count = f.id === "semua" ? files.length : files.filter((x) => x.kind === f.id).length;
              return (
                <li key={f.id} className="shrink-0">
                  <button
                    onClick={() => {
                      setFolder(f.id);
                      setProjectFolder(null);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition",
                      folder === f.id && !projectFolder ? "bg-white/[0.07] text-white" : "text-muted hover:bg-white/[0.04] hover:text-soft",
                    )}
                  >
                    <f.icon className="size-4" strokeWidth={1.6} />
                    <span className="flex-1 text-left">{f.label}</span>
                    <span className="text-[12px] text-muted">{count}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {projects.length > 0 && (
            <div>
              <div className="mb-2 px-3 text-[11px] uppercase tracking-wider text-muted">Folder proyek</div>
              <ul className="flex gap-1 overflow-x-auto lg:flex-col">
                {projects.map((p) => (
                  <li key={p.id} className="shrink-0">
                    <button
                      onClick={() => {
                        setProjectFolder(p.id);
                        setFolder("semua");
                      }}
                      className={cn(
                        "flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] transition",
                        projectFolder === p.id ? "bg-white/[0.07] text-white" : "text-muted hover:bg-white/[0.04] hover:text-soft",
                      )}
                    >
                      <span className="size-3.5 shrink-0 rounded" style={{ background: p.color }} />
                      <span className="flex-1 truncate text-left">{p.name}</span>
                      <span className="text-[12px] text-muted">{files.filter((x) => x.projectId === p.id).length}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 lg:block">
            <div className="flex justify-between text-[13px]">
              <span className="text-soft">Penyimpanan</span>
              <span className="text-muted">{Math.round((used / QUOTA) * 100)}%</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/[0.07]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-flare to-azure"
                style={{ width: `${Math.max(2, Math.min(100, (used / QUOTA) * 100))}%` }}
              />
            </div>
            <div className="mt-2 text-[12px] text-muted">
              {formatBytes(used)} dari {formatBytes(QUOTA)}
            </div>
          </div>
        </aside>

        <section>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari file..." className="input pl-10" />
            </div>
            <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="input sm:w-40" aria-label="Urutkan">
              <option value="terbaru">Terbaru</option>
              <option value="nama">Nama</option>
              <option value="ukuran">Ukuran</option>
            </select>
            <div className="flex rounded-xl border border-white/10 p-1">
              {(["grid", "list"] as const).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={cn("grid size-9 place-items-center rounded-lg", view === v ? "bg-white/10 text-white" : "text-muted")}
                  aria-label={v === "grid" ? "Tampilan grid" : "Tampilan daftar"}
                >
                  {v === "grid" ? <LayoutGrid className="size-4" /> : <List className="size-4" />}
                </button>
              ))}
            </div>
          </div>

          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              void addFiles(e.dataTransfer.files);
            }}
            className={cn(
              "mt-4 rounded-2xl border border-dashed px-4 py-5 text-center text-[13.5px] transition",
              dragging ? "border-sky bg-sky/10 text-white" : "border-white/10 text-muted",
            )}
          >
            <UploadCloud className="mx-auto mb-1.5 size-5" />
            Tarik & lepas file ke sini, atau{" "}
            <button onClick={() => inputRef.current?.click()} className="text-sky underline-offset-2 hover:underline">
              pilih dari perangkat
            </button>
            {notice && <div className="mt-2 text-emerald-300">{notice}</div>}
          </div>

          {visible.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-white/[0.06] py-16 text-center text-muted">Belum ada file di sini.</div>
          ) : view === "grid" ? (
            <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
              {visible.map((f) => {
                const Icon = ICONS[f.kind];
                return (
                  <div key={f.id} className="group overflow-hidden rounded-2xl border border-white/[0.07] bg-[#05070b] transition hover:border-white/15">
                    <div className="relative grid aspect-[4/3] place-items-center overflow-hidden bg-white/[0.02]">
                      {f.preview ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={f.preview} alt={f.name} className="size-full object-cover" />
                      ) : (
                        <div
                          className="grid size-14 place-items-center rounded-2xl"
                          style={{ background: `${TINT[f.kind]}1f`, color: TINT[f.kind] }}
                        >
                          <Icon className="size-7" strokeWidth={1.4} />
                        </div>
                      )}
                      <div className="absolute right-2 top-2 flex gap-1 opacity-0 transition group-hover:opacity-100">
                        <IconButton label="Ganti nama" onClick={() => rename(f)} icon={Pencil} />
                        <IconButton label="Hapus" onClick={() => remove(f)} icon={Trash2} />
                      </div>
                    </div>
                    <div className="p-3">
                      <div className="truncate text-[13.5px] text-white" title={f.name}>
                        {f.name}
                      </div>
                      <div className="mt-0.5 text-[12px] text-muted">
                        {formatBytes(f.size)} · {formatDate(f.createdAt)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 overflow-hidden rounded-2xl border border-white/[0.07]">
              <table className="w-full text-left text-[13.5px]">
                <thead className="bg-white/[0.03] text-muted">
                  <tr>
                    <th className="px-4 py-3 font-normal">Nama</th>
                    <th className="hidden px-4 py-3 font-normal sm:table-cell">Ukuran</th>
                    <th className="hidden px-4 py-3 font-normal md:table-cell">Ditambahkan</th>
                    <th className="w-24 px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {visible.map((f) => {
                    const Icon = ICONS[f.kind];
                    return (
                      <tr key={f.id} className="border-t border-white/[0.05] hover:bg-white/[0.02]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <Icon className="size-4 shrink-0" style={{ color: TINT[f.kind] }} />
                            <span className="truncate text-white">{f.name}</span>
                          </div>
                        </td>
                        <td className="hidden px-4 py-3 text-muted sm:table-cell">{formatBytes(f.size)}</td>
                        <td className="hidden px-4 py-3 text-muted md:table-cell">{formatDate(f.createdAt)}</td>
                        <td className="px-4 py-3">
                          <div className="flex justify-end gap-1">
                            <IconButton label="Ganti nama" onClick={() => rename(f)} icon={Pencil} />
                            <IconButton label="Hapus" onClick={() => remove(f)} icon={Trash2} />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-4 text-[12px] text-muted">
            Versi ini menyimpan daftar file di browser (pratinjau untuk gambar kecil). Sambungkan ke penyimpanan cloud
            untuk menyimpan isi file.
          </p>
        </section>
      </div>
    </PageContainer>
  );
}

function IconButton({ label, onClick, icon: Icon }: { label: string; onClick: () => void; icon: LucideIcon }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-lg bg-black/60 text-soft backdrop-blur hover:bg-white/10 hover:text-white"
    >
      <Icon className="size-3.5" />
    </button>
  );
}
