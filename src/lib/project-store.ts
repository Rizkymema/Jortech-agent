import { BlobPreconditionFailedError, del, get, put } from "@vercel/blob";
import { blobRef } from "./blob";
import { storageReady } from "./credentials";
import { PROJECT_COLORS, emptyCs, type Project, type ProjectResult, type ResultKind } from "./projects";

/**
 * Proyek di server (Vercel Blob, privat): satu berkas JSON berisi semua proyek, dan file hasil per proyek di
 * jorgtech/projects/<id>/<resultId>/<nama-file>. Dipakai bersama oleh dashboard dan server MCP, jadi hasil yang dibuat
 * Claude/AI lain lewat MCP dan hasil dari situs masuk ke folder proyek yang sama.
 */

const INDEX = "jorgtech/projects/index.json";
const MAX_FILE_BYTES = 4 * 1024 * 1024;

type Index = { projects: Project[]; updatedAt: string | null };

export class ProjectError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}

export { storageReady as projectsEnabled };

/** Ubah galat penyimpanan jadi respons JSON untuk route API. */
export function projectErrorResponse(error: unknown) {
  if (error instanceof ProjectError) return Response.json({ error: error.message }, { status: error.status });
  console.error("[projects]", error);
  return Response.json({ error: "Gagal mengakses penyimpanan proyek." }, { status: 500 });
}

async function readIndex(): Promise<{ data: Index; etag: string | null }> {
  const res = await get(blobRef(INDEX), { access: "private", useCache: false });
  if (!res || !res.stream) return { data: { projects: [], updatedAt: null }, etag: null };
  const data = (await new Response(res.stream).json()) as Index;
  return { data: { projects: Array.isArray(data.projects) ? data.projects : [], updatedAt: data.updatedAt ?? null }, etag: res.blob.etag ?? null };
}

export async function listProjects(): Promise<Project[]> {
  if (!storageReady()) return [];
  return (await readIndex()).data.projects;
}

/** Ubah daftar proyek secara aman dari tabrakan (ETag + coba ulang). */
async function mutate<T>(fn: (projects: Project[]) => T): Promise<T> {
  if (!storageReady()) throw new ProjectError("Penyimpanan proyek belum aktif. Hubungkan Vercel Blob di project Vercel.", 503);
  for (let attempt = 0; ; attempt++) {
    const { data, etag } = await readIndex();
    const result = fn(data.projects);
    try {
      await put(INDEX, JSON.stringify({ projects: data.projects, updatedAt: new Date().toISOString() } satisfies Index), {
        access: "private",
        addRandomSuffix: false,
        contentType: "application/json",
        cacheControlMaxAge: 60,
        ...(etag ? { ifMatch: etag } : { allowOverwrite: false }),
      });
      return result;
    } catch (error) {
      const conflict = error instanceof BlobPreconditionFailedError || /already exists/i.test(String((error as Error)?.message));
      if (!conflict || attempt >= 4) throw error;
      await new Promise((r) => setTimeout(r, 120 * (attempt + 1) + Math.random() * 120));
    }
  }
}

const newId = (prefix: string) => `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export function blankProject(input: { name: string; description?: string; category?: string; dueDate?: string }): Project {
  return {
    id: newId("proj"),
    name: input.name.trim().slice(0, 120),
    description: (input.description ?? "").trim().slice(0, 1000),
    category: input.category?.trim() || "Lainnya",
    color: PROJECT_COLORS[Math.floor(Math.random() * PROJECT_COLORS.length)],
    dueDate: input.dueDate ?? "",
    status: "Berjalan",
    createdAt: new Date().toISOString(),
    hired: [],
    tasks: [],
    artifacts: [],
    members: [],
    cs: emptyCs(),
    results: [],
  };
}

export async function createProject(input: { name: string; description?: string; category?: string; dueDate?: string }): Promise<Project> {
  if (!input.name?.trim()) throw new ProjectError("Nama proyek wajib diisi.");
  const project = blankProject(input);
  await mutate((list) => list.unshift(project));
  return project;
}

/** Simpan perubahan proyek dari dashboard. Daftar hasil selalu diambil dari server (bisa bertambah lewat MCP). */
export async function saveProject(next: Project): Promise<Project> {
  return mutate((list) => {
    const i = list.findIndex((p) => p.id === next.id);
    const merged: Project = { ...next, results: i >= 0 ? (list[i].results ?? []) : (next.results ?? []) };
    if (i >= 0) list[i] = merged;
    else list.unshift(merged);
    return merged;
  });
}

/** Impor proyek lama dari browser (sekali), tanpa menimpa yang sudah ada. */
export async function importProjects(items: Project[]): Promise<number> {
  return mutate((list) => {
    const ids = new Set(list.map((p) => p.id));
    const fresh = items.filter((p) => p && typeof p.id === "string" && !ids.has(p.id)).map((p) => ({ ...p, results: p.results ?? [] }));
    list.push(...fresh);
    return fresh.length;
  });
}

export async function deleteProject(id: string): Promise<void> {
  const removed = await mutate((list) => {
    const i = list.findIndex((p) => p.id === id);
    return i >= 0 ? list.splice(i, 1)[0] : null;
  });
  const paths = (removed?.results ?? []).map((r) => r.path);
  if (paths.length) await del(paths).catch(() => {});
}

/** Cari proyek dari id atau nama (tidak peka huruf besar). */
export function findProject(list: Project[], ref: string): Project | undefined {
  const q = ref.trim().toLowerCase();
  return list.find((p) => p.id === ref) ?? list.find((p) => p.name.toLowerCase() === q) ?? list.find((p) => p.name.toLowerCase().includes(q));
}

export function kindOf(fileName: string, mime: string): ResultKind {
  const ext = fileName.split(".").pop()?.toLowerCase() ?? "";
  if (mime.startsWith("image/")) return "gambar";
  if (mime.startsWith("video/")) return "video";
  if (mime.startsWith("audio/")) return "audio";
  if (ext === "html" || ext === "htm") return "html";
  if (["md", "txt", "docx", "doc", "pdf", "rtf"].includes(ext)) return "dokumen";
  if (["xlsx", "xls", "csv", "json"].includes(ext)) return "data";
  if (["js", "ts", "tsx", "jsx", "py", "css", "zip", "sql"].includes(ext)) return "kode";
  if (["pptx", "ppt"].includes(ext)) return "slide";
  return "lainnya";
}

const MIME_BY_EXT: Record<string, string> = {
  html: "text/html; charset=utf-8",
  htm: "text/html; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  txt: "text/plain; charset=utf-8",
  csv: "text/csv; charset=utf-8",
  json: "application/json",
  svg: "image/svg+xml",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  mp4: "video/mp4",
  webm: "video/webm",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  zip: "application/zip",
};

export function mimeFor(fileName: string, given?: string): string {
  if (given && /^[\w.+-]+\/[\w.+-]+/.test(given)) return given;
  return MIME_BY_EXT[fileName.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream";
}

const safeName = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^\w.\- ]+/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 100) || "hasil.txt";

/** Simpan satu hasil (teks atau biner) ke folder proyek. */
export async function saveResult(input: {
  project: string;
  title: string;
  fileName: string;
  content?: string;
  contentBase64?: string;
  mimeType?: string;
  agentId?: string;
  summary?: string;
  source: ProjectResult["source"];
}): Promise<{ project: Project; result: ProjectResult }> {
  if (!storageReady()) throw new ProjectError("Penyimpanan proyek belum aktif. Hubungkan Vercel Blob di project Vercel.", 503);
  const projects = await listProjects();
  const project = findProject(projects, input.project);
  if (!project) throw new ProjectError(`Proyek "${input.project}" tidak ditemukan. Lihat daftar dengan jorgtech_project_list atau buat dengan jorgtech_project_create.`, 404);

  const fileName = safeName(input.fileName);
  const body = input.contentBase64 ? Buffer.from(input.contentBase64, "base64") : Buffer.from(input.content ?? "", "utf8");
  if (!body.length) throw new ProjectError("Isi file kosong. Kirim `content` (teks) atau `contentBase64` (biner).");
  if (body.length > MAX_FILE_BYTES) throw new ProjectError("File terlalu besar (maks 4 MB). Simpan versi ringkas atau bagi menjadi beberapa file.", 413);

  const mime = mimeFor(fileName, input.mimeType);
  const id = newId("res");
  const path = `jorgtech/projects/${project.id}/${id}/${fileName}`;
  await put(path, body, { access: "private", addRandomSuffix: false, contentType: mime });

  const result: ProjectResult = {
    id,
    title: input.title.trim().slice(0, 160) || fileName,
    fileName,
    kind: kindOf(fileName, mime),
    mime,
    size: body.length,
    path,
    source: input.source,
    ...(input.agentId ? { agentId: input.agentId } : {}),
    ...(input.summary ? { summary: input.summary.trim().slice(0, 600) } : {}),
    createdAt: new Date().toISOString(),
  };
  const updated = await mutate((list) => {
    const p = list.find((x) => x.id === project.id);
    if (!p) throw new ProjectError("Proyek terhapus saat menyimpan.", 404);
    p.results = [result, ...(p.results ?? [])];
    return p;
  });
  return { project: updated, result };
}

export async function deleteResult(projectId: string, resultId: string): Promise<void> {
  const removed = await mutate((list) => {
    const p = list.find((x) => x.id === projectId);
    if (!p) return null;
    const r = (p.results ?? []).find((x) => x.id === resultId) ?? null;
    p.results = (p.results ?? []).filter((x) => x.id !== resultId);
    return r;
  });
  if (removed) await del(removed.path).catch(() => {});
}

/** Isi file hasil (stream) untuk pratinjau/unduh di dashboard. */
export async function readResult(projectId: string, resultId: string) {
  const project = (await listProjects()).find((p) => p.id === projectId);
  const result = project?.results?.find((r) => r.id === resultId);
  if (!result) return null;
  const res = await get(blobRef(result.path), { access: "private" });
  if (!res || !res.stream) return null;
  return { result, stream: res.stream };
}
