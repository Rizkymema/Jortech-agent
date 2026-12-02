import { agents, getAgent, type Agent } from "./data";

/** Kata kunci → anggota tim yang paling cocok untuk sebuah tugas. */
const RULES: [RegExp, string][] = [
  [/\b(aplikasi|website|web|app|coding|landing page|toko online|booking)\b/i, "arka"],
  [/\b(hpp|keuangan|laba|rugi|arus kas|margin|modal|proyeksi|harga pokok)\b/i, "sekar"],
  [/\b(rekrut|kandidat|karyawan|hr|sdm|job ?desc|wawancara|onboarding|kinerja)\b/i, "laila"],
  [/\b(pilih|bandingkan|skor|nilai|keputusan|opsi|supplier|klasifikasi)\b/i, "nalar"],
  [/\b(riset|pasar|kompetitor|persona|validasi|tren)\b/i, "rani"],
  [/\b(iklan|ads|meta|ctr|roas|kampanye berbayar)\b/i, "iko"],
  [/\b(komplain|keluhan|cs|pelanggan|balas chat|template chat|faq)\b/i, "sari"],
  [/\b(kalender konten|sosmed|media sosial|instagram|posting|pilar konten)\b/i, "bima"],
  [/\b(seo|google|kata kunci|keyword|meta description)\b/i, "laras"],
  [/\b(closing|jualan|follow ?up|upsell|mahal|calon pembeli)\b/i, "tama"],
  [/\b(sop|checklist|operasional|alur kerja|packing|retur)\b/i, "ojan"],
  [/\b(caption|konten|naskah|artikel|tulis|copy|deskripsi)\b/i, "kiki"],
];

export function matchAgent(text: string): Agent {
  const t = text.trim();
  for (const [re, id] of RULES) if (re.test(t)) return getAgent(id) ?? agents[0];
  return getAgent("kiki") ?? agents[0];
}

const KEY = "jt:launch";

/** Simpan tugas dari kotak peluncur agar langsung dikirim saat halaman chat terbuka. */
export function setLaunch(agentId: string, text: string) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ agentId, text }));
  } catch {
    // abaikan
  }
}

export function peekLaunch(agentId: string): string | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { agentId: string; text: string };
    return data.agentId === agentId ? data.text : null;
  } catch {
    return null;
  }
}

export function clearLaunch() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // abaikan
  }
}
