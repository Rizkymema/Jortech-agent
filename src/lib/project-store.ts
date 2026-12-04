import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { BlobPreconditionFailedError, del, get, head, issueSignedToken, presignUrl, put } from "@vercel/blob";
import { blobRef } from "./blob";
import { GENERATORS, MEDIA_KINDS, generatorById, type MediaKind } from "./media-generators";
import { storageReady } from "./credentials";
import { getAgent } from "./data";
import {
  COLOR_ROLES,
  FACT_KEY_RE,
  HEX_RE,
  MAX_FACTS,
  PROJECT_COLORS,
  emptyCs,
  type BrandAsset,
  type BrandAssetKind,
  type ColorRole,
  type Project,
  type ProjectResult,
  type ProjectTask,
  type ResultKind,
  type TaskStatus,
  TASK_STATUSES,
} from "./projects";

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

/** Petunjuk perbaikan untuk pemilik server, dipakai di semua pesan galat penyimpanan. */
const STORAGE_FIX =
  "Perbaiki di Vercel → project → Storage: hubungkan store Vercel Blob bertipe Private ke project ini (env BLOB_READ_WRITE_TOKEN terisi otomatis), lalu deploy ulang.";

/**
 * Jelaskan galat penyimpanan dengan penyebab aslinya (nama galat + pesan SDK), tanpa membocorkan token.
 * Dipakai tool MCP dan route API agar masalah produksi (store salah, token kedaluwarsa, store publik) bisa dilacak.
 */
export function describeStorageError(error: unknown): string {
  if (error instanceof ProjectError) return error.message;
  const e = error instanceof Error ? error : new Error(String(error));
  const raw = `${e.name}: ${e.message}`.replace(/vercel_blob_rw_[A-Za-z0-9_]+/g, "vercel_blob_rw_***").slice(0, 400);
  const text = `${e.name} ${e.message}`.toLowerCase();
  let cause: string;
  if (/no token found|blob_read_write_token/.test(text)) cause = "Token Vercel Blob tidak ada di server.";
  else if (e.name === "BlobStoreNotFoundError") cause = "Store Vercel Blob tidak ditemukan (sudah dihapus, atau token menunjuk store lain).";
  else if (e.name === "BlobStoreSuspendedError") cause = "Store Vercel Blob ditangguhkan (cek tagihan/batas paket Vercel).";
  else if (e.name === "BlobAccessError" || /forbidden|unauthori[sz]ed|\b40[13]\b/.test(text)) cause = "Akses ke Vercel Blob ditolak: token salah, kedaluwarsa, atau bukan token read-write.";
  else if (/private|public/.test(text) && /access|store/.test(text)) cause = "Tipe akses store tidak cocok: Jorgtech menyimpan file privat, jadi store Vercel Blob harus bertipe Private.";
  else if (e.name === "BlobServiceNotAvailable" || e.name === "BlobRequestAbortedError" || /fetch failed|timeout|econn/.test(text)) cause = "Layanan Vercel Blob tidak terjangkau sementara; coba lagi sebentar.";
  else cause = "Galat tak terduga dari penyimpanan.";
  return `Gagal mengakses penyimpanan proyek. Penyebab: ${cause} (${raw}). ${STORAGE_FIX}`;
}

/** Ubah galat penyimpanan jadi respons JSON untuk route API. */
export function projectErrorResponse(error: unknown) {
  if (error instanceof ProjectError) return Response.json({ error: error.message }, { status: error.status });
  console.error("[projects]", error);
  return Response.json({ error: describeStorageError(error) }, { status: 500 });
}

/** Cek cepat penyimpanan (dibaca saja): untuk jorgtech_server_info dan diagnosis. */
export async function storageStatus(): Promise<{ aktif: boolean; status: string }> {
  if (!storageReady()) return { aktif: false, status: `Belum dihubungkan. ${STORAGE_FIX}` };
  try {
    const list = await listProjects();
    return { aktif: true, status: `Aktif (${list.length} proyek).` };
  } catch (error) {
    console.error("[projects:status]", error);
    return { aktif: false, status: describeStorageError(error) };
  }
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
export async function saveProject(input: Project): Promise<Project> {
  // Validasi brand & fakta dari dashboard dengan aturan yang sama seperti tool MCP.
  const next = applyPatch({ ...input, brand: { aset: input.brand?.aset ?? [] }, fakta: {} }, {
    nada: input.brand?.nada,
    warna: Object.fromEntries(Object.entries(input.brand?.warna ?? {}).filter(([, v]) => v)),
    fakta: Object.fromEntries(Object.entries(input.fakta ?? {}).filter(([k]) => k.trim())),
    generator: input.generator ?? {},
  });
  return mutate((list) => {
    const i = list.findIndex((p) => p.id === next.id);
    const prev = i >= 0 ? list[i] : undefined;
    // Hasil dan aset brand dikelola lewat endpoint/tool sendiri (bisa bertambah lewat MCP): selalu pakai versi server.
    const merged: Project = {
      ...next,
      results: prev ? (prev.results ?? []) : (next.results ?? []),
      // Papan tugas diubah lewat endpoint/tool tugas (bisa bertambah lewat MCP saat dashboard terbuka): pakai versi server.
      tasks: prev ? (prev.tasks ?? []) : (next.tasks ?? []),
      brand: { ...(next.brand ?? {}), aset: prev ? (prev.brand?.aset ?? []) : (next.brand?.aset ?? []) },
    };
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
  const paths = [...(removed?.results ?? []).map((r) => r.path), ...(removed?.brand?.aset ?? []).map((a) => a.path)];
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
  woff2: "font/woff2",
  woff: "font/woff",
  ttf: "font/ttf",
  otf: "font/otf",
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
  qaNotes?: string;
  /** Id upload dari createUploadUrl (file besar yang sudah diunggah langsung ke penyimpanan). */
  uploadId?: string;
  /** Tugas di papan proyek yang diselesaikan hasil ini: otomatis pindah ke "selesai". */
  taskId?: string;
  source: ProjectResult["source"];
}): Promise<{ project: Project; result: ProjectResult; task?: ProjectTask }> {
  if (!storageReady()) throw new ProjectError("Penyimpanan proyek belum aktif. Hubungkan Vercel Blob di project Vercel.", 503);
  const projects = await listProjects();
  const project = findProject(projects, input.project);
  if (!project) throw new ProjectError(`Proyek "${input.project}" tidak ditemukan. Lihat daftar dengan jorgtech_project_list atau buat dengan jorgtech_project_create.`, 404);
  if (input.taskId && !(project.tasks ?? []).some((t) => t.id === input.taskId)) {
    throw new ProjectError(`Tugas "${input.taskId}" tidak ada di proyek "${project.name}". Lihat dengan jorgtech_task_list.`, 404);
  }

  let id: string;
  let path: string;
  let fileName: string;
  let mime: string;
  let size: number;
  if (input.uploadId) {
    // File besar yang sudah diunggah langsung lewat URL bertanda tangan: verifikasi lalu catat.
    const up = verifyUpload(input.uploadId);
    if (!up || up.projectId !== project.id) throw new ProjectError("upload_id tidak valid, kedaluwarsa, atau milik proyek lain. Minta URL baru dengan jorgtech_upload_url.");
    const meta = await head(up.path).catch(() => null);
    if (!meta) throw new ProjectError("File belum diunggah ke URL tersebut (atau upload gagal). Unggah dulu, lalu panggil lagi.", 409);
    ({ id, path, fileName, mime } = up);
    size = meta.size;
    if (size > up.maxBytes) throw new ProjectError("Ukuran file melebihi batas yang diizinkan untuk upload ini.", 413);
  } else {
    fileName = safeName(input.fileName);
    const body = input.contentBase64 ? Buffer.from(input.contentBase64, "base64") : Buffer.from(input.content ?? "", "utf8");
    if (!body.length) throw new ProjectError("Isi file kosong. Kirim `konten` (teks), `contentBase64` (biner), atau `url` (upload_id) untuk file besar.");
    if (body.length > MAX_FILE_BYTES) throw new ProjectError("File terlalu besar untuk dikirim langsung (maks 4 MB). Pakai jorgtech_upload_url untuk file besar.", 413);
    assertQuota(projects, body.length);
    mime = mimeFor(fileName, input.mimeType);
    id = newId("res");
    path = `jorgtech/projects/${project.id}/${id}/${fileName}`;
    size = body.length;
    await put(path, body, { access: "private", addRandomSuffix: false, contentType: mime });
  }

  const result: ProjectResult = {
    id,
    title: input.title.trim().slice(0, 160) || fileName,
    fileName,
    kind: kindOf(fileName, mime),
    mime,
    size,
    path,
    source: input.source,
    ...(input.agentId ? { agentId: input.agentId } : {}),
    ...(input.summary ? { summary: input.summary.trim().slice(0, 600) } : {}),
    ...(input.qaNotes ? { qaNotes: input.qaNotes.trim().slice(0, 2000) } : {}),
    ...(input.taskId ? { taskId: input.taskId } : {}),
    createdAt: new Date().toISOString(),
  };
  let task: ProjectTask | undefined;
  const updated = await mutate((list) => {
    const p = list.find((x) => x.id === project.id);
    if (!p) throw new ProjectError("Proyek terhapus saat menyimpan.", 404);
    p.results = [result, ...(p.results ?? [])];
    const t = input.taskId ? (p.tasks ?? []).find((x) => x.id === input.taskId) : undefined;
    if (t) {
      Object.assign(t, { status: "selesai", resultId: result.id, updatedAt: result.createdAt, ...(input.agentId && !t.agentId ? { agentId: input.agentId } : {}) });
      task = { ...t };
    }
    return p;
  });
  return { project: updated, result, task };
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

/* ---------------- Brand & fakta proyek ---------------- */

const MAX_ASSET_BYTES = 2 * 1024 * 1024;
const ASSET_MIME: Record<BrandAssetKind, RegExp> = {
  font: /^font\/(woff2|woff|ttf|otf)$/,
  logo: /^image\/(png|jpeg|webp|svg\+xml)$/,
  gambar: /^image\/(png|jpeg|webp|svg\+xml|gif)$/,
};

export type ProjectPatch = {
  nama?: string;
  deskripsi?: string;
  nada?: string;
  /** Hex #RRGGBB per peran; null menghapus warna peran itu. */
  warna?: Partial<Record<ColorRole, string | null>>;
  /** Fakta key-value; null menghapus fakta itu. */
  fakta?: Record<string, string | null>;
  /** Generator media per jenis; null kembali ke bawaan. */
  generator?: Partial<Record<MediaKind, string | null>>;
  /** Tim favorit (id agen), menggantikan daftar lama. */
  timFavorit?: string[];
};

export const MAX_FAVORITES = 30;

/** Validasi & terapkan perubahan data proyek (dipakai tool MCP dan dashboard). Melempar ProjectError bila tidak valid. */
export function applyPatch(p: Project, patch: ProjectPatch): Project {
  const next: Project = { ...p, brand: { ...(p.brand ?? {}) }, fakta: { ...(p.fakta ?? {}) } };
  if (patch.nama !== undefined) {
    if (!patch.nama.trim()) throw new ProjectError("Nama proyek tidak boleh kosong.");
    next.name = patch.nama.trim().slice(0, 120);
  }
  if (patch.deskripsi !== undefined) next.description = patch.deskripsi.trim().slice(0, 1000);
  if (patch.nada !== undefined) next.brand!.nada = patch.nada.trim().slice(0, 500);
  if (patch.warna) {
    const warna = { ...(next.brand!.warna ?? {}) };
    for (const [role, hex] of Object.entries(patch.warna)) {
      if (!(COLOR_ROLES as readonly string[]).includes(role)) throw new ProjectError(`Peran warna "${role}" tidak dikenal. Pakai: ${COLOR_ROLES.join(", ")}.`);
      if (hex === null) delete warna[role as ColorRole];
      else if (!HEX_RE.test(hex ?? "")) throw new ProjectError(`Warna ${role} harus hex #RRGGBB, bukan "${hex}".`);
      else warna[role as ColorRole] = hex!.toUpperCase();
    }
    next.brand!.warna = warna;
  }
  if (patch.fakta) {
    for (const [key, value] of Object.entries(patch.fakta)) {
      if (!FACT_KEY_RE.test(key)) throw new ProjectError(`Kunci fakta "${key}" tidak valid: huruf kecil/angka/garis bawah, diawali huruf, maks 40 karakter (mis. tanggal_webinar).`);
      if (value === null) delete next.fakta![key];
      else next.fakta![key] = String(value).trim().slice(0, 500);
    }
    if (Object.keys(next.fakta!).length > MAX_FACTS) throw new ProjectError(`Maksimal ${MAX_FACTS} fakta per proyek.`);
  }
  if (patch.generator) {
    const gen = { ...(p.generator ?? {}) };
    for (const [kind, id] of Object.entries(patch.generator)) {
      if (!(MEDIA_KINDS as readonly string[]).includes(kind)) throw new ProjectError(`Jenis media "${kind}" tidak dikenal. Pakai: ${MEDIA_KINDS.join(", ")}.`);
      if (id === null || id === "") delete gen[kind as MediaKind];
      else {
        const g = generatorById(id!);
        if (!g || !g.jenis.includes(kind as MediaKind)) {
          throw new ProjectError(`Generator "${id}" tidak tersedia untuk ${kind}. Pilihan: ${GENERATORS.filter((x) => x.jenis.includes(kind as MediaKind)).map((x) => x.id).join(", ")}.`);
        }
        gen[kind as MediaKind] = id!;
      }
    }
    next.generator = gen;
  }
  if (patch.timFavorit) {
    const unknown = patch.timFavorit.filter((id) => !getAgent(id));
    if (unknown.length) throw new ProjectError(`Agen tidak dikenal: ${unknown.join(", ")}. Cek dengan jorgtech_list_agents.`);
    if (patch.timFavorit.length > MAX_FAVORITES) throw new ProjectError(`Tim favorit maksimal ${MAX_FAVORITES} agen.`);
    next.hired = Array.from(new Set(patch.timFavorit));
  }
  return next;
}

export async function updateProject(ref: string, patch: ProjectPatch): Promise<Project> {
  return mutate((list) => {
    const p = findProject(list, ref);
    if (!p) throw new ProjectError(`Proyek "${ref}" tidak ditemukan.`, 404);
    const next = applyPatch(p, patch);
    list[list.indexOf(p)] = next;
    return next;
  });
}

/** Unggah font/logo/gambar brand (maks 2 MB). */
export async function addBrandAsset(ref: string, input: { nama: string; tipe: BrandAssetKind; fileName: string; contentBase64: string; mimeType?: string }) {
  if (!storageReady()) throw new ProjectError("Penyimpanan proyek belum aktif. Hubungkan Vercel Blob di project Vercel.", 503);
  const project = findProject(await listProjects(), ref);
  if (!project) throw new ProjectError(`Proyek "${ref}" tidak ditemukan.`, 404);
  if (!["font", "logo", "gambar"].includes(input.tipe)) throw new ProjectError("tipe aset harus font, logo, atau gambar.");
  const fileName = safeName(input.fileName);
  const mime = mimeFor(fileName, input.mimeType).split(";")[0];
  if (!ASSET_MIME[input.tipe].test(mime)) {
    throw new ProjectError(input.tipe === "font" ? "Font harus .woff2/.woff/.ttf/.otf." : "Logo/gambar harus PNG, JPG, WebP, atau SVG.");
  }
  const body = Buffer.from(input.contentBase64, "base64");
  if (!body.length) throw new ProjectError("Isi aset kosong.");
  if (body.length > MAX_ASSET_BYTES) throw new ProjectError("Aset terlalu besar (maks 2 MB).", 413);

  const id = newId("aset");
  const path = `jorgtech/projects/${project.id}/brand/${id}/${fileName}`;
  await put(path, body, { access: "private", addRandomSuffix: false, contentType: mime });
  const asset: BrandAsset = {
    id,
    nama: (input.nama || fileName).trim().slice(0, 80),
    tipe: input.tipe,
    fileName,
    mime,
    size: body.length,
    path,
    createdAt: new Date().toISOString(),
  };
  const updated = await mutate((list) => {
    const p = list.find((x) => x.id === project.id);
    if (!p) throw new ProjectError("Proyek terhapus saat menyimpan.", 404);
    p.brand = { ...(p.brand ?? {}), aset: [...(p.brand?.aset ?? []), asset] };
    return p;
  });
  return { project: updated, asset };
}

export async function deleteBrandAsset(projectId: string, assetId: string): Promise<void> {
  const removed = await mutate((list) => {
    const p = list.find((x) => x.id === projectId);
    if (!p) return null;
    const a = (p.brand?.aset ?? []).find((x) => x.id === assetId) ?? null;
    p.brand = { ...(p.brand ?? {}), aset: (p.brand?.aset ?? []).filter((x) => x.id !== assetId) };
    return a;
  });
  if (removed) await del(removed.path).catch(() => {});
}

/** Isi aset brand (untuk data: URI di brief/render dan pratinjau dashboard). */
export async function readBrandAsset(projectRef: string, assetRef: string): Promise<{ asset: BrandAsset; data: Buffer } | null> {
  const project = findProject(await listProjects(), projectRef);
  const q = assetRef.trim().toLowerCase();
  const asset = project?.brand?.aset?.find((a) => a.id === assetRef || a.nama.toLowerCase() === q || a.fileName.toLowerCase() === q);
  if (!asset) return null;
  const res = await get(blobRef(asset.path), { access: "private" });
  if (!res || !res.stream) return null;
  return { asset, data: Buffer.from(await new Response(res.stream).arrayBuffer()) };
}

/* ---------------- Kuota, upload besar, ambil hasil, publikasi ---------------- */

/** Kuota penyimpanan total (semua proyek), MB. Ubah lewat env STORAGE_QUOTA_MB. */
export function storageQuotaBytes(): number {
  const mb = Number(process.env.STORAGE_QUOTA_MB);
  return (Number.isFinite(mb) && mb > 0 ? mb : 2048) * 1024 * 1024;
}
/** Batas satu file lewat URL upload. */
export const MAX_UPLOAD_BYTES = 200 * 1024 * 1024;
const UPLOAD_MIME = /^(video\/mp4|video\/webm|image\/(png|jpeg|webp|gif)|application\/pdf|text\/html|audio\/(mpeg|wav))$/;

export function storageUsed(list: Project[]): number {
  return list.reduce(
    (sum, p) => sum + (p.results ?? []).reduce((s, r) => s + r.size, 0) + (p.brand?.aset ?? []).reduce((s, a) => s + a.size, 0),
    0,
  );
}

function assertQuota(list: Project[], extra: number) {
  const used = storageUsed(list);
  if (used + extra > storageQuotaBytes()) {
    const mb = (n: number) => `${(n / 1024 / 1024).toFixed(1)} MB`;
    throw new ProjectError(`Kuota penyimpanan penuh (${mb(used)} dari ${mb(storageQuotaBytes())}). Hapus hasil lama di dashboard atau naikkan STORAGE_QUOTA_MB.`, 507);
  }
}

function uploadKey(): Buffer {
  const secret = process.env.AUTH_SECRET?.trim() || process.env.MCP_API_KEY?.trim() || process.env.BLOB_READ_WRITE_TOKEN || "jorgtech-dev";
  return createHmac("sha256", "jorgtech-upload").update(secret).digest();
}

type UploadTicket = { projectId: string; id: string; path: string; fileName: string; mime: string; maxBytes: number; exp: number };

function signUpload(t: UploadTicket): string {
  const body = Buffer.from(JSON.stringify(t)).toString("base64url");
  return `${body}.${createHmac("sha256", uploadKey()).update(body).digest("base64url")}`;
}

function verifyUpload(token: string): UploadTicket | null {
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const expected = createHmac("sha256", uploadKey()).update(body).digest();
  const given = Buffer.from(sig, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const t = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as UploadTicket;
    // Tiket berlaku 24 jam (URL PUT-nya sendiri hanya 1 jam).
    return t.exp + 23 * 3600 * 1000 > Date.now() ? t : null;
  } catch {
    return null;
  }
}

/** URL PUT bertanda tangan untuk mengunggah file besar langsung ke penyimpanan (tanpa lewat server Jorgtech). */
export async function createUploadUrl(ref: string, input: { fileName: string; mimeType?: string; size?: number }) {
  if (!storageReady()) throw new ProjectError("Penyimpanan proyek belum aktif. Hubungkan Vercel Blob di project Vercel.", 503);
  const list = await listProjects();
  const project = findProject(list, ref);
  if (!project) throw new ProjectError(`Proyek "${ref}" tidak ditemukan.`, 404);
  const fileName = safeName(input.fileName);
  const mime = mimeFor(fileName, input.mimeType).split(";")[0];
  if (!UPLOAD_MIME.test(mime)) throw new ProjectError("Tipe file untuk upload: MP4/WebM, PNG/JPG/WebP/GIF, PDF, HTML, MP3/WAV.");
  if (input.size && input.size > MAX_UPLOAD_BYTES) throw new ProjectError("File terlalu besar (maks 200 MB per file).", 413);
  assertQuota(list, input.size ?? 0);

  const id = newId("res");
  const path = `jorgtech/projects/${project.id}/${id}/${fileName}`;
  const validUntil = Date.now() + 3600 * 1000;
  const token = await issueSignedToken({ pathname: path, operations: ["put"], validUntil, allowedContentTypes: [mime], maximumSizeInBytes: MAX_UPLOAD_BYTES });
  const { presignedUrl } = await presignUrl(token, {
    access: "private",
    operation: "put",
    pathname: path,
    validUntil,
    allowedContentTypes: [mime],
    maximumSizeInBytes: MAX_UPLOAD_BYTES,
    addRandomSuffix: false,
    allowOverwrite: false,
  });
  const uploadId = signUpload({ projectId: project.id, id, path, fileName, mime, maxBytes: MAX_UPLOAD_BYTES, exp: validUntil });
  return { project, uploadId, url: presignedUrl, method: "PUT" as const, headers: { "x-content-type": mime, "x-api-version": "13" }, mime, fileName, validUntil };
}

/** Cari hasil dari id di semua proyek. */
export async function findResult(resultId: string): Promise<{ project: Project; result: ProjectResult } | null> {
  for (const p of await listProjects()) {
    const r = p.results?.find((x) => x.id === resultId);
    if (r) return { project: p, result: r };
  }
  return null;
}

const TEXT_INLINE_MAX = 200 * 1024;

/** Isi hasil untuk klien MCP: teks kecil langsung; file besar/biner lewat URL unduh bertanda tangan (1 jam). */
export async function resultForClient(resultId: string): Promise<{ project: Project; result: ProjectResult; text?: string; downloadUrl?: string } | null> {
  const found = await findResult(resultId);
  if (!found) return null;
  const { result } = found;
  const isText = /^(text\/|application\/json|image\/svg)/.test(result.mime);
  if (isText && result.size <= TEXT_INLINE_MAX) {
    const res = await get(blobRef(result.path), { access: "private" });
    if (res?.stream) return { ...found, text: await new Response(res.stream).text() };
  }
  const validUntil = Date.now() + 3600 * 1000;
  const token = await issueSignedToken({ pathname: result.path, operations: ["get"], validUntil });
  const { presignedUrl } = await presignUrl(token, { access: "private", operation: "get", pathname: result.path, validUntil });
  return { ...found, downloadUrl: presignedUrl };
}

/** URL publik situs (untuk halaman yang dipublikasikan). */
export function publicBase(): string {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL?.trim();
  return vercel ? `https://${vercel}` : "";
}

export async function publishResult(resultId: string): Promise<{ result: ProjectResult; url: string }> {
  const found = await findResult(resultId);
  if (!found) throw new ProjectError(`Hasil "${resultId}" tidak ditemukan.`, 404);
  if (found.result.kind !== "html") throw new ProjectError("Hanya halaman HTML yang bisa dipublikasikan.");
  const result = await mutate((list) => {
    const r = list.find((p) => p.id === found.project.id)?.results?.find((x) => x.id === resultId);
    if (!r) throw new ProjectError("Hasil terhapus.", 404);
    r.published ??= { slug: randomBytes(8).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 10) || newId("p"), at: new Date().toISOString() };
    return r;
  });
  return { result, url: `${publicBase()}/p/${result.published!.slug}` };
}

export async function unpublishResult(resultId: string): Promise<ProjectResult> {
  const found = await findResult(resultId);
  if (!found) throw new ProjectError(`Hasil "${resultId}" tidak ditemukan.`, 404);
  return mutate((list) => {
    const r = list.find((p) => p.id === found.project.id)?.results?.find((x) => x.id === resultId);
    if (!r) throw new ProjectError("Hasil terhapus.", 404);
    delete r.published;
    return r;
  });
}

/** Halaman yang dipublikasikan berdasarkan slug (untuk /p/[slug]). */
export async function readPublished(slug: string): Promise<{ result: ProjectResult; html: string } | null> {
  if (!storageReady() || !/^[a-z0-9_]{4,40}$/.test(slug)) return null;
  for (const p of await listProjects()) {
    const r = p.results?.find((x) => x.published?.slug === slug);
    if (r) {
      const res = await get(blobRef(r.path), { access: "private" });
      if (!res?.stream) return null;
      return { result: r, html: await new Response(res.stream).text() };
    }
  }
  return null;
}

/* ---------------- Papan tugas ---------------- */

export const MAX_TASKS = 300;

export type TaskInput = { title: string; agentId?: string; brief?: string; planId?: string; order?: number; status?: TaskStatus };

function cleanTask(input: TaskInput, source: ProjectTask["source"], now: string): ProjectTask {
  const title = input.title?.trim().slice(0, 160);
  if (!title) throw new ProjectError("Judul tugas wajib diisi.");
  if (input.agentId && !getAgent(input.agentId)) throw new ProjectError(`Agen "${input.agentId}" tidak dikenal. Cek dengan jorgtech_list_agents.`);
  if (input.status && !TASK_STATUSES.includes(input.status)) throw new ProjectError(`Status harus salah satu dari: ${TASK_STATUSES.join(", ")}.`);
  return {
    id: newId("task"),
    title,
    status: input.status ?? "antre",
    ...(input.agentId ? { agentId: input.agentId } : {}),
    ...(input.brief?.trim() ? { brief: input.brief.trim().slice(0, 6000) } : {}),
    ...(input.planId ? { planId: input.planId } : {}),
    ...(typeof input.order === "number" ? { order: input.order } : {}),
    source,
    createdAt: now,
    updatedAt: now,
  };
}

/** Tambah satu atau beberapa tugas ke papan proyek. */
export async function createTasks(ref: string, items: TaskInput[], source: ProjectTask["source"]): Promise<{ project: Project; tasks: ProjectTask[] }> {
  if (!items.length) throw new ProjectError("Tidak ada tugas untuk dibuat.");
  const now = new Date().toISOString();
  const tasks = items.map((i) => cleanTask(i, source, now));
  const project = await mutate((list) => {
    const p = findProject(list, ref);
    if (!p) throw new ProjectError(`Proyek "${ref}" tidak ditemukan.`, 404);
    if ((p.tasks ?? []).length + tasks.length > MAX_TASKS) throw new ProjectError(`Papan tugas penuh (maks ${MAX_TASKS}). Hapus tugas lama di dashboard.`);
    p.tasks = [...(p.tasks ?? []), ...tasks];
    return p;
  });
  return { project, tasks };
}

export type TaskChange = { status?: TaskStatus; note?: string | null; resultId?: string | null; title?: string; agentId?: string | null };

/** Pindahkan/ubah tugas (antre -> proses -> selesai/gagal). Tugas dicari di semua proyek bila projectRef kosong. */
export async function updateTask(taskId: string, change: TaskChange, projectRef?: string): Promise<{ project: Project; task: ProjectTask }> {
  if (change.status && !TASK_STATUSES.includes(change.status)) throw new ProjectError(`Status harus salah satu dari: ${TASK_STATUSES.join(", ")}.`);
  if (change.agentId && !getAgent(change.agentId)) throw new ProjectError(`Agen "${change.agentId}" tidak dikenal.`);
  let task!: ProjectTask;
  const project = await mutate((list) => {
    const p = projectRef ? findProject(list, projectRef) : list.find((x) => (x.tasks ?? []).some((t) => t.id === taskId));
    const t = p?.tasks?.find((x) => x.id === taskId);
    if (!p || !t) throw new ProjectError(`Tugas "${taskId}" tidak ditemukan. Lihat id tugas dengan jorgtech_task_list.`, 404);
    if (change.resultId && !(p.results ?? []).some((r) => r.id === change.resultId)) {
      throw new ProjectError(`Hasil "${change.resultId}" tidak ada di proyek "${p.name}".`, 404);
    }
    if (change.status) t.status = change.status;
    if (change.title?.trim()) t.title = change.title.trim().slice(0, 160);
    if (change.agentId === null) delete t.agentId;
    else if (change.agentId) t.agentId = change.agentId;
    if (change.note === null || change.note === "") delete t.note;
    else if (change.note) t.note = change.note.trim().slice(0, 1000);
    if (change.resultId === null) delete t.resultId;
    else if (change.resultId) t.resultId = change.resultId;
    t.updatedAt = new Date().toISOString();
    task = { ...t };
    return p;
  });
  return { project, task };
}

export async function deleteTask(projectId: string, taskId: string): Promise<Project> {
  return mutate((list) => {
    const p = list.find((x) => x.id === projectId);
    if (!p) throw new ProjectError("Proyek tidak ditemukan.", 404);
    p.tasks = (p.tasks ?? []).filter((t) => t.id !== taskId);
    return p;
  });
}
