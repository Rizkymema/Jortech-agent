export type TaskStatus = "antre" | "proses" | "selesai";

export type ProjectTask = { id: string; title: string; status: TaskStatus; agentId?: string };

export type Artifact = { id: string; title: string; kind: "Halaman" | "Dokumen" | "Slide"; published: boolean };

export type Member = { email: string; name: string; role: "Pemilik" | "Editor" | "Pengamat" };

export type CsChannel = { id: "whatsapp" | "telegram" | "web"; active: boolean };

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

export const SEED_PROJECTS: Project[] = [
  {
    id: "proj_sambal",
    name: "Peluncuran Sambal Roa",
    description: "Kampanye peluncuran produk sambal roa botol 200gr untuk marketplace dan Instagram.",
    category: "Pemasaran",
    color: PROJECT_COLORS[1],
    dueDate: "2026-12-20",
    status: "Berjalan",
    createdAt: "2026-11-20T08:00:00Z",
    hired: ["kiki", "iko", "sari", "bima"],
    tasks: [
      { id: "t1", title: "Riset harga kompetitor sambal botol", status: "selesai", agentId: "rani" },
      { id: "t2", title: "5 variasi caption launching", status: "selesai", agentId: "kiki" },
      { id: "t3", title: "Struktur iklan Meta budget 100rb/hari", status: "proses", agentId: "iko" },
      { id: "t4", title: "Template balasan chat pembeli", status: "proses", agentId: "sari" },
      { id: "t5", title: "Kalender konten 2 minggu", status: "antre", agentId: "bima" },
    ],
    artifacts: [
      { id: "a1", title: "Landing page promo launching", kind: "Halaman", published: true },
      { id: "a2", title: "Brief kampanye", kind: "Dokumen", published: false },
    ],
    members: [],
    cs: emptyCs(),
  },
];

export function progressOf(p: Project) {
  if (!p.tasks.length) return 0;
  return Math.round((p.tasks.filter((t) => t.status === "selesai").length / p.tasks.length) * 100);
}
