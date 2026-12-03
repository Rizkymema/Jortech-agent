export type TaskStatus = "antre" | "proses" | "selesai";

export type ProjectTask = { id: string; title: string; status: TaskStatus; agentId?: string };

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
  hired: string[];
  tasks: ProjectTask[];
  artifacts: Artifact[];
  members: Member[];
  cs: { channels: CsChannel[]; agentId: string; greeting: string };
  /** Hasil kerja di server (kosong bila penyimpanan belum aktif). */
  results?: ProjectResult[];
};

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
