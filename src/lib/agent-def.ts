import type { Agent, AgentCategory } from "./data";

/** Warna avatar per kategori (agen tambahan belum punya foto, jadi pakai gradien + inisial). */
const CATEGORY_COLORS: Record<AgentCategory, [string, string]> = {
  Manajemen: ["#94a3b8", "#3b6dff"],
  Pemasaran: ["#ff8a1f", "#ff6fb5"],
  Iklan: ["#ff8a1f", "#ffd166"],
  Konten: ["#ff6fb5", "#ff8a1f"],
  Riset: ["#3bd4ff", "#3b6dff"],
  Penjualan: ["#ffac0a", "#3b6dff"],
  Keputusan: ["#ffd166", "#ff8a1f"],
  Video: ["#b06bff", "#3b6dff"],
  Desain: ["#ff6fb5", "#b06bff"],
  "Kursus & Ebook": ["#34d399", "#3bd4ff"],
  Game: ["#22d3ee", "#b06bff"],
  Pengembangan: ["#ff8a1f", "#3b6dff"],
  Keuangan: ["#ffac0a", "#ff5f1f"],
  SDM: ["#7da4ff", "#b06bff"],
  Operasional: ["#94a3b8", "#3b6dff"],
  Produktivitas: ["#7da4ff", "#34d399"],
  "Ekspor & Logistik": ["#22d3ee", "#3b6dff"],
  "Konstruksi & Interior": ["#ffac0a", "#94a3b8"],
  Properti: ["#34d399", "#ffac0a"],
  Kesehatan: ["#34d399", "#22d3ee"],
  Asuransi: ["#3b6dff", "#34d399"],
  Pelatihan: ["#ffd166", "#34d399"],
  Kuliner: ["#ff5f1f", "#ffd166"],
  Layanan: ["#34d399", "#3b6dff"],
};

/**
 * Definisi ringkas satu agen tambahan.
 * `focus` menjadi inti system prompt: apa yang dikerjakan dan bentuk keluarannya.
 */
export function agent(
  id: string,
  name: string,
  role: string,
  category: AgentCategory,
  description: string,
  skills: string[],
  starters: string[],
  focus: string,
): Agent {
  return { id, name, role, category, model: "Claude", description, skills, starters, colors: CATEGORY_COLORS[category], focus };
}
