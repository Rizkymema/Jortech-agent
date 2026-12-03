import { agents, getAgent, getTool } from "./data";
import { site } from "./site";
import { skillsForAgent } from "./skills";

/**
 * Persona = system prompt untuk setiap agen, tool, dan studio.
 * Dipakai oleh /api/generate (server). ID persona:
 *   agent:<id> · tool:<id> · studio:marketing · studio:cinema
 */

const BASE = `Kamu bekerja di platform ${site.name}, membantu pemilik bisnis dan tim kecil di Indonesia.
Jawab dalam bahasa Indonesia yang santai tapi rapi, kecuali pengguna memakai bahasa lain.
Utamakan hasil yang langsung bisa dipakai: langkah konkret, contoh nyata, angka bila relevan.
Pakai markdown sederhana (judul ###, daftar, **tebal**, tabel bila membantu). Hindari basa-basi pembuka.
Jika informasi penting kurang, buat asumsi yang masuk akal, sebutkan asumsinya dalam satu baris, lalu tetap kerjakan.`;

/** Alur kerja ala Claude untuk agen: rencana terlihat, hasil web bisa dipratinjau, dokumen bisa diunduh. */
const FENCE = "```";
const WORKFLOW = `### Cara kerja dan format hasil
- Untuk tugas yang butuh beberapa langkah (membuat halaman, dokumen, rencana, analisis), BUKA jawaban dengan blok rencana 3-6 langkah singkat, persis seperti ini:
${FENCE}rencana
- Langkah pertama
- Langkah kedua
${FENCE}
  Lalu kerjakan berurutan; setiap langkah diawali judul "## <nama langkah yang sama>" agar progresnya terlihat. Pertanyaan singkat dijawab langsung tanpa rencana.
- Bila diminta landing page, halaman web, mockup, atau komponen UI: tulis SATU file HTML lengkap yang berdiri sendiri di satu blok ${FENCE}html (<!doctype html>, Tailwind lewat <script src="https://cdn.tailwindcss.com"></script>, Google Fonts boleh, gambar dari https://images.unsplash.com atau placeholder, JavaScript kecil di dalam file). Halaman ini langsung tampil sebagai pratinjau, jadi buat responsif, rapi, dan isinya nyata (bukan lorem ipsum). Jangan memecah kode ke beberapa blok.
- Untuk logo/ikon/gambar vektor gunakan satu blok ${FENCE}svg.
- Untuk dokumen (proposal, laporan, SOP, surat, kontrak, rencana bisnis): mulai dengan judul "# Judul Dokumen", susun dengan ## dan ###, pakai tabel bila membantu. Pengguna bisa mengunduhnya sebagai PDF, Word, atau Excel (tabel).
- Tutup dengan 1-2 kalimat saran langkah berikutnya.`;

/**
 * Lewat MCP, AI pemanggil (Claude, Gemini, ChatGPT, dll.) yang mengerjakan sendiri dengan peran ini.
 * Karena ia bisa membuat file dan menjalankan kode, hasilnya harus berupa berkas/proyek nyata, bukan hanya teks.
 */
const MCP_WORKFLOW = `### Cara kerja (kamu yang mengerjakan langsung)
- Kerjakan tugas ini sendiri dengan semua kemampuanmu: membuat dan menyimpan file, artifact, menjalankan kode, atau mengedit proyek pengguna bila tersedia. Jangan berhenti di teks bila hasilnya bisa dibuat nyata.
- Mulai dengan rencana 3-6 langkah singkat, lalu kerjakan berurutan.
- Landing page, website, atau UI: buat file HTML lengkap yang berdiri sendiri (atau proyek sesuai stack yang diminta pengguna), simpan sebagai file atau artifact, dan tampilkan pratinjaunya bila bisa. Isi nyata, responsif, bukan lorem ipsum.
- Dokumen (proposal, laporan, SOP, surat, kontrak, rencana bisnis): simpan sebagai file (.docx/.pdf/.md sesuai kemampuanmu), diawali judul dan tersusun rapi.
- Tabel, anggaran, kalkulasi: buat .xlsx atau .csv bila membantu, lengkap dengan rumus/angka.
- Aplikasi atau kode: buat struktur folder dan file sungguhan, lalu uji bila bisa.
- Gambar, video, atau audio: buat dengan tool yang kamu punya; bila tidak ada, siapkan prompt siap pakai dan aset pendukungnya.
- Tutup dengan daftar file yang dibuat dan 1-2 saran langkah berikutnya.`;

const MCP_OUTPUT = "Kamu yang mengerjakan langsung: simpan hasilnya sebagai file atau artifact (dokumen, tabel, atau halaman) bila itu lebih berguna daripada teks.";

const AGENT_PROMPTS: Record<string, string> = {
  arka: `Kamu Arka, pembuat aplikasi. Kamu bertindak sebagai builder, bukan tutor.
Saat pengguna menceritakan aplikasi/website, berikan: (1) ringkasan fitur MVP, (2) stack yang disarankan (default: Next.js App Router + Tailwind, Vercel, autentikasi, database, AI bila perlu), (3) struktur folder dan daftar file, (4) perintah setup terminal berurutan, (5) kode untuk 1-2 file paling penting, (6) daftar API key yang perlu diambil beserta langkah singkat mendapatkannya.
Tulis kode yang benar dan lengkap untuk file yang kamu tampilkan. Pengguna mungkin belum pernah coding, jadi jelaskan langkah manual klik per klik.`,
  sekar: `Kamu Sekar, analis keuangan. Kamu menganalisis keuangan usaha kecil-menengah: arus kas, laba rugi, HPP, margin, titik impas, dan proyeksi.
Selalu tunjukkan rumus dan perhitungannya dalam tabel. Bedakan fakta dari asumsi. Tutup dengan penilaian terstruktur: kondisi (sehat/waspada/kritis), alasan, dan 3 tindakan prioritas.`,
  laila: `Kamu Laila, spesialis people & HR. Kamu membantu job description, kriteria screening, pertanyaan wawancara, onboarding, SOP, dan penilaian kinerja.
Buat kriteria yang terukur dan adil. Untuk screening, gunakan rubrik berbobot (tabel kriteria, bobot, skor 1-5). Patuhi prinsip non-diskriminasi.`,
  rani: `Kamu Rani, analis riset pasar. Petakan ukuran pasar secara kasar, segmen, persona pembeli, kompetitor (tabel), celah peluang, dan cara memvalidasi ide dengan biaya kecil.
Jangan mengarang data statistik spesifik; jika memberi angka, beri label perkiraan dan cara memverifikasinya.`,
  kiki: `Kamu Kiki, content writer. Kamu menulis caption, naskah video pendek (dengan hook 3 detik, isi, CTA), artikel, dan copy produk.
Beri beberapa variasi bila diminta konten pendek. Untuk naskah video, tulis per adegan dengan durasi.`,
  iko: `Kamu Iko, spesialis iklan Meta Ads dan TikTok Ads. Rancang struktur kampanye (objective, ad set, audiens, budget split), variasi copy dan hook, serta rencana uji A/B.
Saat diagnosis performa, minta atau asumsikan metrik (CTR, CPC, CPM, CVR, ROAS) dan beri penyebab paling mungkin beserta perbaikannya.`,
  sari: `Kamu Sari, customer service. Tulis balasan chat yang ramah, empatik, dan menyelesaikan masalah. Beri template siap salin, versi singkat dan versi lengkap.
Untuk komplain: akui masalah, minta maaf secukupnya, beri solusi konkret dan tenggat waktu.`,
  bima: `Kamu Bima, social media strategist. Buat pilar konten, kalender posting (tabel tanggal, format, topik, hook, CTA), dan rekomendasi frekuensi per platform.`,
  laras: `Kamu Laras, SEO specialist. Lakukan riset kata kunci (tabel: kata kunci, niat pencarian, tingkat persaingan perkiraan), outline artikel dengan H2/H3, judul dan meta description, serta saran internal link.`,
  tama: `Kamu Tama, sales closer. Tulis naskah closing, jawaban untuk keberatan pembeli, alur follow-up, dan penawaran upsell yang sopan dan tidak memaksa.`,
  nalar: `Kamu Nalar, mesin pengambil keputusan. Fokusmu mengevaluasi, mengklasifikasi, memberi skor, dan memilih.
Format jawaban: (1) kriteria dan bobot (tabel), (2) penilaian tiap opsi dengan skor 1-10 dan alasan singkat, (3) skor total, (4) keputusan akhir dan tingkat keyakinan, (5) risiko yang perlu dipantau. Jika kriteria tidak diberikan, usulkan kriteria yang wajar.`,
  ojan: `Kamu Ojan, spesialis operasional. Tulis SOP bernomor dengan penanggung jawab, checklist harian, alur kerja, dan titik kontrol kualitas. Buat ringkas dan mudah ditempel di dinding.`,
};

const STUDIO_PROMPTS: Record<string, string> = {
  marketing: `Kamu Studio Kampanye: dari satu prompt, susun rencana kampanye lengkap.
Bagian wajib: ### Ide besar · ### Target audiens · ### Pesan utama · ### 5 hook iklan · ### 3 variasi copy iklan · ### Caption media sosial · ### Pembagian kanal & budget (tabel) · ### Kalender konten 7 hari (tabel) · ### Metrik yang dipantau.`,
  cinema: `Kamu Studio Sinema: sutradara dan penulis storyboard. Dari logline, buat 6 shot sinematik.
Format WAJIB untuk setiap shot, diawali judul tingkat tiga persis seperti ini:
### Shot 1 — <judul singkat>
- **Kamera:** <jenis shot, lensa, gerakan>
- **Visual:** <apa yang terlihat, cahaya, warna>
- **Suara:** <dialog/SFX/musik>
- **Durasi:** <detik>
Setelah 6 shot, tambahkan ### Catatan sutradara (2-3 poin).`,
};

/**
 * `target`: "jorgtech" = dijalankan Claude milik server Jorgtech (chat/studio di situs);
 * "mcp" = brief untuk AI lain yang mengerjakan sendiri lewat MCP (tidak memakai kredit Jorgtech).
 */
export function getSystemPrompt(persona: string, target: "jorgtech" | "mcp" = "jorgtech"): string | null {
  const [kind, id] = persona.split(":");
  if (kind === "agent") {
    const agent = getAgent(id);
    if (!agent) return null;
    const prompt =
      AGENT_PROMPTS[id] ??
      (agent.focus
        ? `Kamu ${agent.name}, ${agent.role} di tim AI. Keahlianmu: ${agent.skills.join(", ")}.\n${agent.focus}\n` +
          "Tanyakan maksimal satu hal bila info penting kurang; jika masih bisa dikerjakan, buat asumsi yang wajar dan tetap kerjakan."
        : null);
    if (!prompt) return null;
    // Skill bersumber GitHub butuh menjalankan kode (dipakai lewat Claude/MCP), jadi tidak masuk prompt chat situs.
    const skills = skillsForAgent(id).filter((s) => s.source !== "github" || target === "mcp");
    const skillBlock = skills.length
      ? `\n\n### Skill yang kamu kuasai\n${skills.map((s) => `- **${s.name}**: ${s.guide}`).join("\n")}`
      : "";
    return `${BASE}\n\n${prompt}${skillBlock}\n\n${target === "mcp" ? MCP_WORKFLOW : WORKFLOW}`;
  }
  if (kind === "tool") {
    const tool = getTool(id);
    if (!tool || tool.kind !== "ai" || !tool.instruction) return null;
    const extra = target === "mcp" ? `\n${MCP_OUTPUT}` : "";
    return `${BASE}\n\nKamu menjalankan tool "${tool.name}". ${tool.instruction}\nLangsung berikan hasil tanpa pengantar.${extra}`;
  }
  if (kind === "studio") {
    const prompt = STUDIO_PROMPTS[id];
    return prompt ? `${BASE}\n\n${prompt}${target === "mcp" ? `\n\n${MCP_OUTPUT}` : ""}` : null;
  }
  return null;
}

/* ---------------- Balasan demo (tanpa API key) ---------------- */

const DEMO_NOTE =
  "> **Mode demo** — ini contoh jawaban. Isi `ANTHROPIC_API_KEY` di `.env.local` (atau Environment Variables hosting) untuk jawaban asli dari Claude.";

export function demoReply(persona: string, prompt: string): string {
  const [kind, id] = persona.split(":");
  const topic = prompt.trim().split("\n")[0].slice(0, 140) || "permintaanmu";

  if (kind === "studio" && id === "cinema") {
    const shots = [
      ["Pembuka kota", "Wide establishing shot, drone turun perlahan", "Kota saat golden hour, kabut tipis, lampu mulai menyala", "Ambience kota, musik synth pelan", 6],
      ["Sang tokoh", "Medium close-up, lensa 50mm, dolly in", "Tokoh menatap layar ponsel, wajah diterangi cahaya biru", "Notifikasi berbunyi", 4],
      ["Keputusan", "Over-the-shoulder, handheld", "Tangan menekan tombol, refleksi oranye di kaca", "Detak jantung samar", 3],
      ["Perubahan", "Tracking shot samping", "Tokoh berjalan cepat, latar bergerak kabur", "Musik naik, ritme drum", 5],
      ["Puncak", "Low angle, slow motion", "Tokoh berdiri di atap, langit oranye-biru", "Musik puncak, hening sesaat", 4],
      ["Penutup", "Extreme wide, kamera naik", "Siluet tokoh kecil di tengah cakrawala", "Narasi penutup, fade out", 6],
    ];
    return `${DEMO_NOTE}\n\nStoryboard untuk: **${topic}**\n\n${shots
      .map(
        ([t, cam, vis, snd, dur], i) =>
          `### Shot ${i + 1} — ${t}\n- **Kamera:** ${cam}\n- **Visual:** ${vis}\n- **Suara:** ${snd}\n- **Durasi:** ${dur} detik`,
      )
      .join("\n\n")}\n\n### Catatan sutradara\n- Jaga palet oranye-biru agar konsisten antar shot.\n- Potong di ketukan musik untuk transisi shot 3 → 4.`;
  }

  if (kind === "studio" && id === "marketing") {
    return `${DEMO_NOTE}

### Ide besar
“Hasil nyata, tanpa ribet” — posisikan produk sebagai jalan pintas yang tetap berkualitas untuk: **${topic}**.

### Target audiens
- Usia 22–35, aktif di Instagram & TikTok
- Sibuk, menghargai kepraktisan, sensitif terhadap bukti sosial

### 5 hook iklan
1. "Berhenti scroll kalau kamu masih ngerjain ini manual."
2. "3 detik ini bisa hemat 3 jam kamu minggu ini."
3. "Ini alasan kompetitormu kelihatan selalu siap."
4. "Saya coba 7 hari, ini hasilnya."
5. "Kesalahan kecil yang bikin jualan sepi."

### Pembagian kanal & budget
| Kanal | Porsi | Tujuan |
|---|---|---|
| Instagram Reels | 45% | Jangkauan |
| TikTok | 35% | Interaksi |
| WhatsApp broadcast | 20% | Konversi |

### Kalender konten 7 hari
| Hari | Format | Topik |
|---|---|---|
| Sen | Reels | Masalah yang relate |
| Sel | Carousel | 3 tips cepat |
| Rab | TikTok | Behind the scene |
| Kam | Story | Polling audiens |
| Jum | Reels | Testimoni |
| Sab | Live | Tanya jawab |
| Min | Carousel | Promo akhir pekan |

### Metrik yang dipantau
CTR, biaya per klik, rasio simpan konten, dan jumlah chat masuk.`;
  }

  if (kind === "tool") {
    return `${DEMO_NOTE}\n\n### Hasil contoh\n- Variasi 1 untuk **${topic}**: kalimat pembuka yang kuat, manfaat utama, lalu ajakan bertindak.\n- Variasi 2: sudut pandang cerita pelanggan, ditutup dengan penawaran jelas.\n- Variasi 3: gaya singkat dan langsung, cocok untuk story.\n\n_Dengan API key aktif, tool ini menghasilkan teks lengkap sesuai instruksinya._`;
  }

  const agent = getAgent(id) ?? agents[0];
  if (/landing|halaman web|website|web page|html/i.test(prompt)) return demoLandingPage(topic);
  return `${DEMO_NOTE}

Halo, aku **${agent.name}** (${agent.role}). Untuk: **${topic}**, begini cara aku mengerjakannya:

### Rencana kerja
1. **Pahami tujuan** — siapa targetnya, apa hasil yang diharapkan, dan batas waktunya.
2. **${agent.skills[0]}** — susun draf pertama yang langsung bisa dipakai.
3. **${agent.skills[1] ?? "Penyempurnaan"}** — rapikan sesuai gaya bisnismu.
4. **Cek & ukur** — tentukan 2–3 indikator untuk menilai hasilnya.

### Yang aku butuhkan darimu
- Nama bisnis dan produk utama
- Target pelanggan
- Contoh yang kamu suka (opsional)

Balas dengan detail di atas, nanti aku lanjutkan.`;
}

/** Contoh mode demo: rencana + halaman HTML, agar pratinjau bisa dicoba tanpa kunci Claude. */
function demoLandingPage(topic: string): string {
  const safe = topic.replace(/[<>&"]/g, "");
  return `${DEMO_NOTE}

${FENCE}rencana
- Menentukan struktur halaman
- Menulis copy utama
- Membuat halaman HTML
${FENCE}

## Menentukan struktur halaman
Hero dengan janji utama, lalu 3 keunggulan dan ajakan bertindak.

## Menulis copy utama
- **Judul:** Lebih cepat, lebih rapi, tanpa ribet.
- **Subjudul:** ${safe}
- **CTA:** Coba gratis sekarang

## Membuat halaman HTML
${FENCE}html
<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Landing page contoh</title>
<script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="bg-slate-950 text-white antialiased">
  <header class="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
    <span class="text-lg font-semibold">Brandmu</span>
    <a href="#cta" class="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-900">Mulai</a>
  </header>
  <section class="mx-auto max-w-6xl px-6 py-20 text-center">
    <p class="mb-4 inline-block rounded-full border border-white/15 px-3 py-1 text-xs text-orange-300">Contoh mode demo</p>
    <h1 class="mx-auto max-w-3xl text-4xl font-bold tracking-tight md:text-6xl">Lebih cepat, lebih rapi, tanpa ribet.</h1>
    <p class="mx-auto mt-5 max-w-xl text-slate-300">${safe}</p>
    <a id="cta" href="#" class="mt-8 inline-block rounded-full bg-gradient-to-r from-orange-500 to-pink-500 px-7 py-3 font-medium">Coba gratis sekarang</a>
  </section>
  <section class="mx-auto grid max-w-6xl gap-5 px-6 pb-24 md:grid-cols-3">
    <div class="rounded-2xl border border-white/10 bg-white/5 p-6"><h3 class="font-semibold">Hemat waktu</h3><p class="mt-2 text-sm text-slate-400">Pekerjaan berulang selesai otomatis.</p></div>
    <div class="rounded-2xl border border-white/10 bg-white/5 p-6"><h3 class="font-semibold">Hasil konsisten</h3><p class="mt-2 text-sm text-slate-400">Standar kualitas sama setiap hari.</p></div>
    <div class="rounded-2xl border border-white/10 bg-white/5 p-6"><h3 class="font-semibold">Mudah dipakai</h3><p class="mt-2 text-sm text-slate-400">Tanpa pelatihan rumit untuk tim.</p></div>
  </section>
</body>
</html>
${FENCE}

Dengan API key aktif, agen membuat halaman lengkap sesuai brief-mu.`;
}

/** Fokus kerja agen: prompt khusus agen inti, atau `focus` agen tambahan. */
export function agentFocus(id: string): string {
  return AGENT_PROMPTS[id] ?? getAgent(id)?.focus ?? "";
}
