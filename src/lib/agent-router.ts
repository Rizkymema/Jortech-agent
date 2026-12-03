import { agents, getAgent, type Agent } from "./data";

/**
 * Memilih agen yang paling cocok untuk sebuah tugas berdasarkan kata kunci (gratis, tanpa memanggil AI).
 * Dipakai oleh tool MCP jorgtech_kerjakan dan kotak tugas di dashboard.
 *  1. Nama agen yang disebut eksplisit ("pakai Lingga", "minta Fadli", "@kiki") selalu menang.
 *  2. Selain itu, skor dari frasa peran/keahlian yang muncul utuh di tugas + kecocokan kata.
 */

const STOPWORDS = new Set(
  (
    "buatkan buat bikin bikinin tolong bantu bantuin saya aku kami kita untuk utk buat yang dan atau di ke dari dengan dgn pada " +
    "ini itu mau ingin pengen perlu minta pakai pake gunakan agent agen ya dong deh sih nih sebuah satu beberapa cara apa " +
    "bagaimana gimana kenapa jadi agar supaya bisa harus tentang soal juga lagi baru semua the a an of to for please make create " +
    "lebih paling sama tanpa per hari minggu bulan tahun"
  ).split(/\s+/),
);

/** Sinonim sehari-hari → istilah yang ada di data agen. */
const SYNONYMS: [RegExp, string][] = [
  [/\b(lp|landing)\b/g, "landing page"],
  [/\b(web|situs)\b/g, "website"],
  [/\b(fb ads|facebook ads|iklan fb|iklan facebook|iklan ig|iklan instagram)\b/g, "meta ads"],
  [/\b(ig)\b/g, "instagram"],
  [/\b(tt|tiktokan)\b/g, "tiktok"],
  [/\b(yt)\b/g, "youtube"],
  [/\b(reels|shorts)\b/g, "video pendek"],
  [/\b(gaji|slip gaji)\b/g, "payroll"],
  [/\b(pph ?21)\b/g, "pph 21"],
  [/\b(cv|lamaran)\b/g, "screening cv"],
  [/\b(jd|jobdesk|job desc)\b/g, "job description"],
  [/\b(logo)\b/g, "identitas brand logo"],
  [/\b(rebranding|branding)\b/g, "brand"],
  [/\b(render|visualisasi|3d interior)\b/g, "prompt render desain"],
  [/\b(ruang tamu|kamar|dapur|ruangan|kamar mandi|japandi|skandinavia|minimalis)\b/g, "interior ruang"],
  [/\b(sales|salesman|tim jualan)\b/g, "penjualan"],
  [/\b(komisi|insentif|bonus sales)\b/g, "kompensasi target"],
  [/\b(rencanakan|perencanaan)\b/g, "rencana proyek"],
  [/\b(rab|anggaran biaya|boq)\b/g, "rab quantity surveyor estimasi biaya"],
  [/\b(renov|renovasi)\b/g, "renovasi konstruksi"],
  [/\b(resto|restoran|kafe|cafe|warung|kedai)\b/g, "fnb kuliner menu"],
  [/\b(klinik|dokter|pasien|apotek)\b/g, "kesehatan klinik"],
  [/\b(polis|premi)\b/g, "asuransi polis"],
  [/\b(rumah dijual|jual rumah|listing)\b/g, "listing properti"],
  [/\b(ebook|e-book)\b/g, "ebook"],
  [/\b(kursus|kelas online|e-course|ecourse)\b/g, "kursus"],
  [/\b(game|gim)\b/g, "game"],
  [/\b(apk|android|ios)\b/g, "aplikasi mobile"],
  [/\b(otomatis|otomatisasi|otomasi|zapier|n8n|webhook|integrasi|sheets|spreadsheet)\b/g, "otomasi integrasi"],
  [/\b(iklan tiktok|tiktok ads)\b/g, "tiktok ads"],
  [/\b(iklan google|google ads|adwords)\b/g, "google ads"],
  [/\b(izin|perizinan|nib|pirt|halal|oss)\b/g, "perizinan izin"],
  [/\b(dbd|demam|penyakit|gizi|imunisasi|diabetes|hipertensi|stunting|vaksin|kehamilan|obat)\b/g, "kesehatan"],
  [/\b(story ?board)\b/g, "storyboard"],
  [/\b(notulen|notula|catatan rapat)\b/g, "notulen rapat"],
  [/\b(ekspor|export|impor|import)\b/g, "ekspor"],
];

/** Bentuk kata yang disamakan (desainer ≈ desain). */
const LEMMA: Record<string, string> = { desainer: "desain", designer: "desain", design: "desain", penulisan: "tulis", menulis: "tulis" };

const tokenize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9&/+\s-]/g, " ")
    .split(/[\s/-]+/)
    .map((w) => LEMMA[w] ?? w)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));

/** Kata jabatan umum yang tidak membedakan peran. */
const GENERIC_ROLE = new Set(
  "spesialis specialist analis penulis pembuat manajer manager lead perancang pengelola asisten produser ahli pemandu pembaca".split(" "),
);

function normalize(task: string): string {
  let t = ` ${task.toLowerCase()} `;
  for (const [re, add] of SYNONYMS) if (re.test(t)) t += ` ${add} `;
  return t.replace(/\s+/g, " ");
}

type Profile = { agent: Agent; phrases: string[]; weights: Map<string, number>; roleTokens: string[] };

const profiles: Profile[] = agents.map((agent) => {
  const weights = new Map<string, number>();
  const add = (text: string, w: number) => {
    for (const tok of tokenize(text)) weights.set(tok, Math.max(weights.get(tok) ?? 0, w));
  };
  add(agent.description, 1);
  add(agent.category, 2);
  for (const s of agent.skills) add(s, 3);
  add(agent.role, 4);
  const phrases = [agent.role, ...agent.skills].map((p) => p.toLowerCase().replace(/[()]/g, "")).filter((p) => p.includes(" "));
  // Direktur adalah generalis: tidak mendapat bonus peran, menang hanya lewat kata strategi di tugas.
  const isDirector = /^(direktur|director)\b/i.test(agent.role);
  const roleTokens = isDirector ? [] : tokenize(agent.role).filter((t) => !GENERIC_ROLE.has(t));
  return { agent, phrases, weights, roleTokens };
});

/** Bobot kelangkaan (IDF): kata yang dipakai sedikit agen ("storyboard") lebih menentukan daripada kata umum ("iklan"). */
const docFreq = new Map<string, number>();
for (const p of profiles) for (const term of p.weights.keys()) docFreq.set(term, (docFreq.get(term) ?? 0) + 1);
const idf = (term: string) => Math.min(4.5, 1 + Math.log(profiles.length / (docFreq.get(term) ?? 1)));

/** Frasa peran/keahlian yang muncul utuh di tugas adalah sinyal terkuat. */
const PHRASE_BONUS = 20;

/** Cocokkan kata tugas dengan kata agen; terima akhiran sederhana (iklan → iklannya, rencana → rencanakan). */
function tokenMatch(word: string, term: string) {
  return word === term || (term.length >= 4 && word.startsWith(term));
}

export type RouteResult = { agent: Agent; explicit: boolean; reasons: string[]; alternatives: Agent[] };

/** Agen yang disebut eksplisit di tugas: "pakai Lingga", "minta Fadli", "agen Kiki", "@kiki". */
function explicitAgent(task: string): Agent | undefined {
  const m = /(?:@|\b(?:pakai|pake|gunakan|minta|oleh|agen|agent|panggil|suruh|sama)\s+)([a-z]+)/gi;
  for (const match of task.matchAll(m)) {
    const name = match[1].toLowerCase();
    const found = agents.find((a) => a.id === name || a.name.toLowerCase() === name);
    if (found) return found;
  }
  return undefined;
}

/** Cari agen dari id atau nama (tidak peka huruf besar). */
export function findAgent(idOrName: string): Agent | undefined {
  const key = idOrName.trim().toLowerCase();
  return getAgent(key) ?? agents.find((a) => a.name.toLowerCase() === key);
}

export function routeAgent(task: string): RouteResult {
  const named = explicitAgent(task);
  if (named) return { agent: named, explicit: true, reasons: [`disebut langsung: ${named.name}`], alternatives: [] };

  const text = normalize(task);
  const words = tokenize(text);
  const scored = profiles
    .map((p) => {
      let score = 0;
      const reasons: string[] = [];
      // Separuh atau lebih kata khas peran ada di tugas → agen ini spesialisnya; makin banyak yang cocok makin kuat.
      const roleHits = p.roleTokens.filter((t) => words.some((word) => tokenMatch(word, t))).length;
      if (roleHits > 0 && roleHits * 2 >= p.roleTokens.length) {
        score += 10 * roleHits;
        reasons.push(p.agent.role.toLowerCase());
      }
      for (const phrase of p.phrases) {
        if (text.includes(phrase)) {
          score += PHRASE_BONUS;
          reasons.push(phrase);
        }
      }
      for (const [term, w] of p.weights) {
        if (words.some((word) => tokenMatch(word, term))) {
          score += w * idf(term);
          if (w >= 3 && !reasons.some((r) => r.includes(term))) reasons.push(term);
        }
      }
      return { agent: p.agent, score, reasons };
    })
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score < 3) {
    const pm = getAgent("damar") ?? agents[0];
    return { agent: pm, explicit: false, reasons: ["tidak ada spesialis yang jelas, jadi Manajer Proyek memecah tugasnya"], alternatives: [] };
  }
  return {
    agent: best.agent,
    explicit: false,
    reasons: best.reasons.slice(0, 3),
    alternatives: scored.slice(1, 4).filter((s) => s.score >= best.score * 0.6).map((s) => s.agent),
  };
}
