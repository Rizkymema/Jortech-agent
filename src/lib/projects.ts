export const TASK_STATUSES = ["antre", "proses", "selesai", "gagal"] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];
export const TASK_STATUS_LABEL: Record<TaskStatus, string> = { antre: "Antre", proses: "Dikerjakan", selesai: "Selesai", gagal: "Gagal" };

/** Tugas di papan proyek. Bisa dibuat dari dashboard atau dari MCP (rencana direktur / jorgtech_task_create). */
export type ProjectTask = {
  id: string;
  title: string;
  status: TaskStatus;
  agentId?: string;
  /** Brief/instruksi langkah (mis. dari rencana direktur). */
  brief?: string;
  /** Catatan terakhir: alasan gagal, revisi, atau ringkasan hasil. */
  note?: string;
  /** Hasil yang menyelesaikan tugas ini (id hasil di folder proyek). */
  resultId?: string;
  /** Id rencana tim (jorgtech_team_plan) dan urutan langkahnya. */
  planId?: string;
  order?: number;
  source?: "mcp" | "situs";
  createdAt?: string;
  updatedAt?: string;
};

export type Artifact = { id: string; title: string; kind: "Halaman" | "Dokumen" | "Slide"; published: boolean };

export type Member = { email: string; name: string; role: "Pemilik" | "Editor" | "Pengamat" };

export type CsChannel = { id: "whatsapp" | "telegram" | "web"; active: boolean };

export type ResultKind = "html" | "dokumen" | "data" | "gambar" | "video" | "audio" | "kode" | "slide" | "lainnya";

/** Hasil kerja yang tersimpan di folder proyek (server), dari situs maupun dari Claude/AI lain lewat MCP. */
export type ProjectResult = {
  id: string;
  title: string;
  fileName: string;
  kind: ResultKind;
  mime: string;
  size: number;
  path: string;
  source: "mcp" | "situs";
  agentId?: string;
  summary?: string;
  /** Catatan QA dari agen (mis. hasil cek contact sheet, kriteria lolos). */
  qaNotes?: string;
  /** Tugas di papan proyek yang diselesaikan hasil ini. */
  taskId?: string;
  /** Halaman HTML yang dipublikasikan: slug URL publik /p/<slug>. */
  published?: { slug: string; at: string };
  createdAt: string;
};

export type Project = {
  id: string;
  name: string;
  description: string;
  category: string;
  color: string;
  dueDate: string;
  status: "Berjalan" | "Ditunda" | "Selesai";
  createdAt: string;
  /** Tim favorit proyek (id agen). Hanya prioritas: semua agen tetap bisa dipanggil langsung. */
  hired: string[];
  tasks: ProjectTask[];
  artifacts: Artifact[];
  members: Member[];
  cs: { channels: CsChannel[]; agentId: string; greeting: string };
  /** Hasil kerja di server (kosong bila penyimpanan belum aktif). */
  results?: ProjectResult[];
  /** Identitas brand: warna per peran, nada bahasa, dan aset (font/logo/gambar). */
  brand?: ProjectBrand;
  /** Fakta key-value yang wajib dipakai agen (mis. tanggal_webinar, harga, link_daftar). */
  fakta?: Record<string, string>;
  /** Generator media pilihan proyek per jenis (id dari lib/media-generators), mis. { video: "google-flow" }. */
  generator?: Partial<Record<"video" | "gambar" | "suara" | "musik", string>>;
};

export const COLOR_ROLES = ["latar", "utama", "aksen", "cta", "teks"] as const;
export type ColorRole = (typeof COLOR_ROLES)[number];
export const COLOR_ROLE_LABEL: Record<ColorRole, string> = { latar: "Latar", utama: "Utama", aksen: "Aksen", cta: "Tombol/CTA", teks: "Teks" };

export type BrandAssetKind = "font" | "logo" | "gambar";
export type BrandAsset = {
  id: string;
  nama: string;
  tipe: BrandAssetKind;
  fileName: string;
  mime: string;
  size: number;
  path: string;
  createdAt: string;
};

export type ProjectBrand = {
  warna?: Partial<Record<ColorRole, string>>;
  nada?: string;
  aset?: BrandAsset[];
};

export const HEX_RE = /^#[0-9a-fA-F]{6}$/;
export const FACT_KEY_RE = /^[a-z][a-z0-9_]{0,39}$/;
export const MAX_FACTS = 100;

export const PROJECT_CATEGORIES = ["Pemasaran", "Produk digital", "Toko online", "Konten", "Operasional", "Lainnya"];

export const PROJECT_COLORS = [
  "linear-gradient(135deg,#ff8a1f,#3b6dff)",
  "linear-gradient(135deg,#ffac0a,#ff5f1f)",
  "linear-gradient(135deg,#7da4ff,#b06bff)",
  "linear-gradient(135deg,#34d399,#3bd4ff)",
  "linear-gradient(135deg,#ff6fb5,#ff8a1f)",
];

export function emptyCs(): Project["cs"] {
  return {
    channels: [
      { id: "whatsapp", active: false },
      { id: "telegram", active: false },
      { id: "web", active: false },
    ],
    agentId: "sari",
    greeting: "Halo kak! Terima kasih sudah menghubungi kami. Ada yang bisa dibantu?",
  };
}

/** Proyek awal: kosong. Proyek dibuat sendiri oleh pengguna. */
export const NO_PROJECTS: Project[] = [];

export function progressOf(p: Project) {
  if (!p.tasks.length) return 0;
  return Math.round((p.tasks.filter((t) => t.status === "selesai").length / p.tasks.length) * 100);
}
