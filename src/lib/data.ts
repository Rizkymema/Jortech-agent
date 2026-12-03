import {
  Bot,
  Clapperboard,
  Film,
  ImageIcon,
  LayoutGrid,
  Megaphone,
  PlugZap,
  Shapes,
  type LucideIcon,
} from "lucide-react";
import { AVATAR_IDS, BANNER_IDS } from "./agent-images";
import { creativeAgents } from "./agents/kreatif";
import { industryAgents } from "./agents/industri";
import { marketingAgents } from "./agents/pemasaran";

/* ============================== AGENTS ============================== */

export type AgentCategory =
  | "Manajemen"
  | "Pemasaran"
  | "Iklan"
  | "Konten"
  | "Video"
  | "Desain"
  | "Kursus & Ebook"
  | "Riset"
  | "Penjualan"
  | "Layanan"
  | "Keputusan"
  | "Pengembangan"
  | "Game"
  | "Keuangan"
  | "SDM"
  | "Operasional"
  | "Produktivitas"
  | "Ekspor & Logistik"
  | "Konstruksi & Interior"
  | "Properti"
  | "Kesehatan"
  | "Asuransi"
  | "Pelatihan"
  | "Kuliner";

export type Agent = {
  id: string;
  name: string;
  role: string;
  category: AgentCategory;
  model: string;
  description: string;
  skills: string[];
  starters: string[];
  colors: [string, string];
  isNew?: boolean;
  avatar?: string;
  /** Banner lebar (tokoh di kanan, tanpa teks) hasil Google Flow; teks ditulis UI di atasnya. */
  banner?: string;
  /** Inti system prompt untuk agen tambahan (agen inti memakai prompt di personas.ts). */
  focus?: string;
};

const coreAgents: Agent[] = [
  {
    id: "arka",
    name: "Arka",
    role: "Pembuat Aplikasi",
    category: "Pengembangan",
    model: "Claude",
    description:
      "Ceritakan aplikasi atau website yang kamu mau. Arka menyusun struktur project, file, dan langkah setup dari nol.",
    skills: ["Next.js & React", "Struktur project", "Panduan API key", "Deploy Vercel"],
    starters: [
      "Bikin web toko baju online",
      "Mau bikin app booking salon",
      "Landing page untuk kelas online",
    ],
    colors: ["#ff8a1f", "#3b6dff"],
    isNew: true,
  },
  {
    id: "sekar",
    name: "Sekar",
    role: "Analis Keuangan",
    category: "Keuangan",
    model: "Nalar",
    description:
      "Analisis arus kas, laba rugi, HPP, dan proyeksi. Sekar memberi penilaian terstruktur, bukan sekadar teks.",
    skills: ["Arus kas", "HPP & margin", "Proyeksi", "Rasio keuangan"],
    starters: [
      "Hitung HPP kopi susu 250ml",
      "Analisis laba rugi bulan ini",
      "Cara menyusun proyeksi 6 bulan",
    ],
    colors: ["#ffac0a", "#ff5f1f"],
    isNew: true,
  },
  {
    id: "laila",
    name: "Laila",
    role: "People & HR",
    category: "SDM",
    model: "Nalar",
    description:
      "Susun job description, saring kandidat dengan kriteria yang jelas, dan siapkan SOP onboarding karyawan.",
    skills: ["Job description", "Screening CV", "Onboarding", "Penilaian kinerja"],
    starters: [
      "Buat job desc admin marketplace",
      "Kriteria screening CS online",
      "Template penilaian kinerja bulanan",
    ],
    colors: ["#7da4ff", "#b06bff"],
    isNew: true,
  },
  {
    id: "rani",
    name: "Rani",
    role: "Riset Pasar",
    category: "Riset",
    model: "Claude",
    description:
      "Petakan kompetitor, persona pembeli, dan peluang pasar sebelum kamu keluar uang untuk produksi.",
    skills: ["Analisis kompetitor", "Persona pembeli", "Validasi ide", "Tren pasar"],
    starters: [
      "Riset pasar skincare lokal",
      "Persona pembeli sepatu lari",
      "Validasi ide bisnis katering sehat",
    ],
    colors: ["#3bd4ff", "#3b6dff"],
  },
  {
    id: "kiki",
    name: "Kiki",
    role: "Penulis Konten",
    category: "Konten",
    model: "Claude",
    description:
      "Tulis caption, artikel, naskah video pendek, dan copy produk dengan gaya bahasa brand kamu.",
    skills: ["Caption", "Naskah Reels/TikTok", "Artikel SEO", "Deskripsi produk"],
    starters: [
      "Naskah TikTok 30 detik untuk madu",
      "5 caption IG untuk launching",
      "Artikel blog tips merawat sepatu",
    ],
    colors: ["#ff6fb5", "#ff8a1f"],
  },
  {
    id: "iko",
    name: "Iko",
    role: "Spesialis Iklan",
    category: "Iklan",
    model: "Claude",
    description:
      "Rancang struktur kampanye Meta & TikTok Ads, variasi copy, dan target audiens yang masuk akal untuk budget kamu.",
    skills: ["Meta Ads", "TikTok Ads", "Copy iklan", "Struktur kampanye"],
    starters: [
      "Struktur iklan budget 100rb/hari",
      "10 variasi hook iklan hijab",
      "Kenapa CTR iklan saya rendah?",
    ],
    colors: ["#ff8a1f", "#ffd166"],
  },
  {
    id: "sari",
    name: "Sari",
    role: "Layanan Pelanggan",
    category: "Layanan",
    model: "Claude",
    description:
      "Siapkan template balasan chat, tangani komplain dengan sopan, dan susun FAQ untuk toko online kamu.",
    skills: ["Template chat", "Komplain", "FAQ", "Follow-up"],
    starters: [
      "Balas komplain paket telat",
      "Template sapaan chat WhatsApp",
      "FAQ toko aksesoris HP",
    ],
    colors: ["#34d399", "#3b6dff"],
  },
  {
    id: "bima",
    name: "Bima",
    role: "Strategi Media Sosial",
    category: "Konten",
    model: "Claude",
    description:
      "Rencana konten bulanan, pilar konten, dan jadwal posting yang konsisten untuk Instagram, TikTok, dan YouTube.",
    skills: ["Kalender konten", "Pilar konten", "Analisis akun", "Tren"],
    starters: [
      "Kalender konten 30 hari kedai kopi",
      "Pilar konten untuk bengkel motor",
      "Ide konten edukasi skincare",
    ],
    colors: ["#b06bff", "#ff6fb5"],
  },
  {
    id: "laras",
    name: "Laras",
    role: "Spesialis SEO",
    category: "Konten",
    model: "Claude",
    description:
      "Riset kata kunci, struktur artikel, dan optimasi halaman supaya website kamu ditemukan di Google.",
    skills: ["Riset kata kunci", "On-page SEO", "Struktur artikel", "Meta tag"],
    starters: [
      "Kata kunci untuk jasa laundry",
      "Outline artikel 'cara memilih helm'",
      "Audit judul & meta halaman produk",
    ],
    colors: ["#22d3ee", "#34d399"],
  },
  {
    id: "tama",
    name: "Tama",
    role: "Closing Penjualan",
    category: "Penjualan",
    model: "Claude",
    description:
      "Naskah closing, jawaban keberatan pembeli, dan alur follow-up yang mengubah chat jadi transaksi.",
    skills: ["Naskah closing", "Keberatan pembeli", "Follow-up", "Upsell"],
    starters: [
      "Jawab 'kok mahal ya kak?'",
      "Alur follow-up 3 hari",
      "Naskah upsell paket bundling",
    ],
    colors: ["#ffac0a", "#3b6dff"],
  },
  {
    id: "nalar",
    name: "Nalar",
    role: "Mesin Keputusan",
    category: "Keputusan",
    model: "Nalar",
    description:
      "Evaluasi informasi, klasifikasi, beri skor, dan pilih opsi terbaik berdasarkan kriteria yang kamu tetapkan.",
    skills: ["Evaluasi", "Klasifikasi", "Penilaian", "Pilihan terstruktur"],
    starters: [
      "Pilih supplier terbaik dari 3 opsi",
      "Skor 5 ide produk ini",
      "Klasifikasikan keluhan pelanggan",
    ],
    colors: ["#ffd166", "#ff8a1f"],
    isNew: true,
  },
  {
    id: "ojan",
    name: "Ojan",
    role: "Operasional & SOP",
    category: "Operasional",
    model: "Claude",
    description:
      "Tulis SOP, checklist harian, dan alur kerja tim supaya operasional jalan tanpa harus diawasi terus.",
    skills: ["SOP", "Checklist", "Alur kerja", "Pembagian tugas"],
    starters: [
      "SOP packing pesanan marketplace",
      "Checklist buka toko harian",
      "Alur retur barang",
    ],
    colors: ["#94a3b8", "#3b6dff"],
  },
];

export const agents: Agent[] = [...coreAgents, ...marketingAgents, ...creativeAgents, ...industryAgents];

// Gambar hasil Google Flow: hanya agen yang terdaftar di agent-images.ts (file gambarnya pasti ada).
// Agen lain memakai avatar gradien + inisial dan banner generatif sampai gambarnya dibuat.
{
  const avatars = new Set(AVATAR_IDS);
  const banners = new Set(BANNER_IDS);
  for (const a of agents) {
    if (avatars.has(a.id)) a.avatar = `/images/tim/${a.id}.jpg`;
    if (banners.has(a.id)) a.banner = `/images/tim/banner/${a.id}.jpg`;
  }
}

export function getAgent(id: string) {
  return agents.find((a) => a.id === id);
}

/* ============================== STUDIOS ============================== */

export type Studio = {
  id: string;
  name: string;
  description: string;
  href: string;
  icon: LucideIcon;
  image: string;
  badge?: "Baru";
  colors: [string, string];
};

export const studios: Studio[] = [
  {
    id: "gambar",
    name: "Studio Gambar",
    description: "Foto produk, poster, dan aset iklan dari satu kalimat.",
    href: "/app/studio/gambar",
    icon: ImageIcon,
    image: "/images/studio/gambar.jpg",
    colors: ["#ff6fb5", "#7da4ff"],
  },
  {
    id: "video",
    name: "Studio Video",
    description: "Klip pendek dengan kontrol gerak kamera.",
    href: "/app/studio/video",
    icon: Film,
    image: "/images/studio/video.jpg",
    colors: ["#3bd4ff", "#3b6dff"],
  },
  {
    id: "kampanye",
    name: "Studio Kampanye",
    description: "Rencana kampanye lengkap dari satu brief.",
    href: "/app/studio/kampanye",
    icon: Megaphone,
    image: "/images/studio/kampanye.jpg",
    colors: ["#ffac0a", "#ff5f1f"],
  },
  {
    id: "sinema",
    name: "Studio Sinema",
    description: "Logline jadi storyboard 6 shot beserta arahan kamera.",
    href: "/app/studio/sinema",
    icon: Clapperboard,
    image: "/images/studio/sinema.jpg",
    colors: ["#ff8a1f", "#b06bff"],
  },
  {
    id: "papan",
    name: "Papan Ide",
    description: "Rangkai prompt, gambar, dan video di satu kanvas.",
    href: "/app/studio/papan",
    icon: Shapes,
    image: "/images/studio/papan.jpg",
    badge: "Baru",
    colors: ["#34d399", "#3bd4ff"],
  },
  {
    id: "tim",
    name: "Tim AI",
    description: "Pilih anggota tim sesuai tugas, lalu beri arahan.",
    href: "/app/tim",
    icon: Bot,
    image: "/images/studio/tim.jpg",
    colors: ["#ff8a1f", "#3b6dff"],
  },
  {
    id: "integrasi",
    name: "Integrasi & CLI",
    description: "Sambungkan tools bisnis dan pakai dari terminal.",
    href: "/app/integrasi",
    icon: PlugZap,
    image: "/images/studio/integrasi.jpg",
    badge: "Baru",
    colors: ["#b06bff", "#3b6dff"],
  },
];

/** Studio kreatif saja (tanpa Tim AI & Integrasi), urutan tab di halaman Studio. */
export const creativeStudios = studios.filter((s) => s.href.startsWith("/app/studio/"));

export const workforceIcon = LayoutGrid;

/* ============================== NEWS ============================== */

export type NewsItem = {
  id: string;
  title: string;
  summary: string;
  body: string[];
  date: string;
  tag: string;
  image: string;
  href?: string;
  colors: [string, string];
};

export const news: NewsItem[] = [
  {
    id: "nalar",
    title: "Nalar: mesin keputusan untuk tim AI-mu",
    summary:
      "Model penilai untuk keputusan yang terstruktur dan terukur, plus dua anggota tim baru: Sekar (Analis Keuangan) dan Laila (People & HR).",
    body: [
      "Nalar tidak dirancang untuk menulis panjang. Tugasnya menimbang: memberi bobot pada kriteria, menilai setiap opsi, lalu memilih dengan alasan yang bisa diperiksa.",
      "Cocok untuk keputusan yang berulang, misalnya memilih supplier, menyaring kandidat, atau mengelompokkan keluhan pelanggan.",
      "Sekar memakai Nalar untuk membaca arus kas dan margin, sedangkan Laila memakainya untuk rubrik rekrutmen. Keduanya sudah ada di menu Tim AI.",
    ],
    date: "2026-11-18",
    tag: "Rilis",
    image: "/images/kabar/nalar.jpg",
    href: "/app/tim/nalar",
    colors: ["#ffd166", "#ff8a1f"],
  },
  {
    id: "video",
    title: "Studio Video: kontrol gerak kamera & format vertikal",
    summary: "Atur gerakan kamera, durasi, dan rasio 9:16 langsung dari satu panel, termasuk model video terbaru.",
    body: [
      "Kini kamu bisa memilih gerakan kamera seperti dolly in, orbit, atau crane naik sebelum merender.",
      "Format vertikal 9:16 siap untuk Reels dan TikTok, sementara 16:9 untuk YouTube dan presentasi.",
    ],
    date: "2026-11-07",
    tag: "Studio",
    image: "/images/kabar/video.jpg",
    href: "/app/studio/video",
    colors: ["#3bd4ff", "#3b6dff"],
  },
  {
    id: "arka",
    title: "Kenalan dengan Arka, pembuat aplikasi",
    summary: "Jelaskan aplikasi yang kamu bayangkan dalam satu-dua kalimat, Arka menyusun kerangka project dan langkah setupnya.",
    body: [
      "Arka memulai dari daftar fitur paling inti, lalu menyusun struktur folder, perintah instalasi, dan kode untuk file-file terpenting.",
      "Bagian yang butuh tanganmu, seperti mengambil API key, dijelaskan klik demi klik.",
    ],
    date: "2026-10-28",
    tag: "Tim baru",
    image: "/images/kabar/arka.jpg",
    href: "/app/tim/arka",
    colors: ["#ff8a1f", "#3b6dff"],
  },
  {
    id: "otomasi",
    title: "Tugas terjadwal untuk tim AI",
    summary: "Laporan mingguan, ringkasan chat, dan pengingat follow-up bisa berjalan sendiri sesuai jadwal.",
    body: [
      "Tentukan tugas, pilih anggota tim, lalu atur jadwalnya. Hasilnya dikirim ke Berkas atau ke tools yang tersambung.",
      "Kamu hanya dihubungi saat ada keputusan yang perlu diambil.",
    ],
    date: "2026-10-12",
    tag: "Fitur",
    image: "/images/kabar/otomasi.jpg",
    href: "/app/tim",
    colors: ["#34d399", "#3b6dff"],
  },
  {
    id: "workshop",
    title: "Workshop offline: rakit tim AI pertamamu",
    summary: "Satu hari praktik langsung bersama tim kami, dari riset, konten, iklan, sampai layanan pelanggan.",
    body: [
      "Peserta membawa kasus bisnisnya sendiri dan pulang dengan alur kerja tim AI yang sudah berjalan.",
      "Jadwal kota berikutnya diumumkan di halaman ini.",
    ],
    date: "2026-09-30",
    tag: "Acara",
    image: "/images/kabar/workshop.jpg",
    colors: ["#b06bff", "#ff6fb5"],
  },
];

/* ============================== TOOLS ============================== */

export type ToolField = {
  name: string;
  label: string;
  placeholder: string;
  type?: "text" | "textarea" | "number" | "select";
  options?: string[];
};

export type ToolDef = {
  id: string;
  name: string;
  description: string;
  category: "Konten" | "Bisnis" | "Utilitas" | "Marketing";
  kind: "ai" | "hpp" | "tts";
  fields: ToolField[];
  instruction?: string;
};

export const tools: ToolDef[] = [
  {
    id: "caption",
    name: "Generator Caption",
    description: "Caption Instagram/TikTok lengkap dengan hook, isi, CTA, dan hashtag.",
    category: "Konten",
    kind: "ai",
    fields: [
      { name: "produk", label: "Produk / topik", placeholder: "Contoh: Sambal roa botol 200gr" },
      {
        name: "gaya",
        label: "Gaya bahasa",
        placeholder: "",
        type: "select",
        options: ["Santai", "Lucu", "Profesional", "Emosional"],
      },
    ],
    instruction:
      "Buat 3 variasi caption media sosial berbahasa Indonesia. Tiap variasi: hook 1 baris, isi 2-3 kalimat, CTA, lalu 8 hashtag relevan.",
  },
  {
    id: "deskripsi-produk",
    name: "Deskripsi Produk",
    description: "Deskripsi marketplace yang rapi: manfaat, spesifikasi, dan FAQ singkat.",
    category: "Marketing",
    kind: "ai",
    fields: [
      { name: "produk", label: "Nama produk", placeholder: "Contoh: Tumbler stainless 750ml" },
      {
        name: "detail",
        label: "Detail penting",
        placeholder: "Bahan, ukuran, keunggulan, isi paket...",
        type: "textarea",
      },
    ],
    instruction:
      "Tulis deskripsi produk marketplace berbahasa Indonesia dengan bagian: Judul SEO (maks 70 karakter), Manfaat utama (bullet), Spesifikasi (bullet), Isi paket, dan FAQ singkat (3 pertanyaan).",
  },
  {
    id: "hook-iklan",
    name: "Hook Iklan",
    description: "10 hook pembuka iklan video yang bikin orang berhenti scroll.",
    category: "Marketing",
    kind: "ai",
    fields: [
      { name: "produk", label: "Produk", placeholder: "Contoh: Kursus bahasa Inggris online" },
      { name: "target", label: "Target pembeli", placeholder: "Contoh: Mahasiswa tingkat akhir" },
    ],
    instruction:
      "Tulis 10 hook pembuka iklan video (maks 12 kata per hook) berbahasa Indonesia untuk produk dan target ini. Beri label sudut pandangnya (masalah, rasa penasaran, bukti, dll).",
  },
  {
    id: "ringkas",
    name: "Ringkas Teks",
    description: "Ringkas dokumen panjang jadi poin-poin yang mudah dibaca.",
    category: "Utilitas",
    kind: "ai",
    fields: [
      { name: "teks", label: "Teks", placeholder: "Tempel teks yang ingin diringkas...", type: "textarea" },
    ],
    instruction:
      "Ringkas teks berikut dalam bahasa Indonesia: 1 kalimat inti, lalu 3-6 poin penting, lalu tindakan yang disarankan bila ada.",
  },
  {
    id: "terjemah",
    name: "Penerjemah",
    description: "Terjemahkan teks dengan nada yang tetap natural.",
    category: "Utilitas",
    kind: "ai",
    fields: [
      { name: "teks", label: "Teks", placeholder: "Teks yang ingin diterjemahkan...", type: "textarea" },
      {
        name: "bahasa",
        label: "Ke bahasa",
        placeholder: "",
        type: "select",
        options: ["Inggris", "Indonesia", "Jawa", "Arab", "Mandarin", "Jepang"],
      },
    ],
    instruction:
      "Terjemahkan teks ke bahasa tujuan dengan nada natural. Tampilkan hanya hasil terjemahan, lalu satu baris catatan bila ada istilah yang perlu diperhatikan.",
  },
  {
    id: "judul-youtube",
    name: "Judul YouTube",
    description: "Judul + deskripsi + tag yang ramah pencarian.",
    category: "Konten",
    kind: "ai",
    fields: [{ name: "topik", label: "Topik video", placeholder: "Contoh: Cara ganti oli motor matic" }],
    instruction:
      "Buat 8 opsi judul YouTube (maks 70 karakter), 1 deskripsi 3 paragraf, dan 15 tag. Bahasa Indonesia.",
  },
  {
    id: "email-followup",
    name: "Email Follow-up",
    description: "Email follow-up yang sopan dan tidak terkesan memaksa.",
    category: "Bisnis",
    kind: "ai",
    fields: [
      { name: "konteks", label: "Konteks", placeholder: "Contoh: Calon klien belum membalas penawaran jasa desain", type: "textarea" },
    ],
    instruction:
      "Tulis 2 versi email follow-up berbahasa Indonesia (singkat dan lebih lengkap), masing-masing dengan subjek email.",
  },
  {
    id: "nama-brand",
    name: "Nama Brand",
    description: "Ide nama brand yang mudah diingat beserta alasannya.",
    category: "Bisnis",
    kind: "ai",
    fields: [
      { name: "bisnis", label: "Jenis bisnis", placeholder: "Contoh: Laundry kiloan premium" },
      { name: "nuansa", label: "Nuansa", placeholder: "Contoh: modern, ramah, lokal" },
    ],
    instruction:
      "Beri 12 ide nama brand untuk bisnis ini, masing-masing dengan alasan 1 kalimat. Kelompokkan menjadi: Lugas, Kreatif, dan Bahasa lokal.",
  },
  {
    id: "hpp",
    name: "Kalkulator HPP",
    description: "Hitung HPP per porsi, harga jual, dan margin. Langsung di browser.",
    category: "Bisnis",
    kind: "hpp",
    fields: [],
  },
  {
    id: "tts",
    name: "Teks ke Suara",
    description: "Ubah teks jadi suara memakai suara bawaan perangkatmu.",
    category: "Utilitas",
    kind: "tts",
    fields: [],
  },
];

export function getTool(id: string) {
  return tools.find((t) => t.id === id);
}

/* ============================== CONNECTORS ============================== */

export type Connector = {
  id: string;
  name: string;
  description: string;
  category: "Produktivitas" | "Komunikasi" | "Marketplace" | "Iklan" | "Developer";
  color: string;
  short: string;
};

export const connectors: Connector[] = [
  { id: "gdrive", name: "Google Drive", description: "Baca dan simpan dokumen ke Drive.", category: "Produktivitas", color: "#34a853", short: "GD" },
  { id: "gmail", name: "Gmail", description: "Susun draf dan ringkas email masuk.", category: "Komunikasi", color: "#ea4335", short: "GM" },
  { id: "gsheets", name: "Google Sheets", description: "Tarik laporan dan isi tabel otomatis.", category: "Produktivitas", color: "#0f9d58", short: "GS" },
  { id: "notion", name: "Notion", description: "Tulis SOP dan catatan langsung ke Notion.", category: "Produktivitas", color: "#e5e7eb", short: "N" },
  { id: "slack", name: "Slack", description: "Kirim ringkasan harian ke channel tim.", category: "Komunikasi", color: "#e01e5a", short: "SL" },
  { id: "whatsapp", name: "WhatsApp Business", description: "Balas chat pelanggan dengan template.", category: "Komunikasi", color: "#25d366", short: "WA" },
  { id: "shopee", name: "Shopee", description: "Pantau pesanan dan stok toko.", category: "Marketplace", color: "#ee4d2d", short: "SP" },
  { id: "tokopedia", name: "Tokopedia", description: "Sinkron produk dan pesanan.", category: "Marketplace", color: "#42b549", short: "TP" },
  { id: "meta-ads", name: "Meta Ads", description: "Baca performa kampanye Facebook & IG.", category: "Iklan", color: "#1877f2", short: "MA" },
  { id: "tiktok-ads", name: "TikTok Ads", description: "Analisis iklan dan kreatif TikTok.", category: "Iklan", color: "#ff0050", short: "TT" },
  { id: "github", name: "GitHub", description: "Buat repo dan PR dari Vibe Coding.", category: "Developer", color: "#f0f6fc", short: "GH" },
  { id: "figma", name: "Figma", description: "Ambil desain untuk dijadikan kode.", category: "Developer", color: "#a259ff", short: "FG" },
  { id: "gcal", name: "Google Calendar", description: "Jadwalkan rapat dan pengingat tugas.", category: "Produktivitas", color: "#4285f4", short: "GC" },
  { id: "gdocs", name: "Google Docs", description: "Simpan brief dan laporan sebagai dokumen.", category: "Produktivitas", color: "#4285f4", short: "GD" },
  { id: "telegram", name: "Telegram", description: "Bot balas chat dan kirim notifikasi.", category: "Komunikasi", color: "#29a9eb", short: "TG" },
  { id: "outlook", name: "Outlook", description: "Kelola email dan kalender Microsoft.", category: "Komunikasi", color: "#0a64d6", short: "OL" },
  { id: "lazada", name: "Lazada", description: "Pantau pesanan dan ulasan toko.", category: "Marketplace", color: "#f57224", short: "LZ" },
  { id: "tiktokshop", name: "TikTok Shop", description: "Sinkron katalog dan pesanan live.", category: "Marketplace", color: "#ff0050", short: "TS" },
  { id: "google-ads", name: "Google Ads", description: "Riset kata kunci dan performa iklan.", category: "Iklan", color: "#fbbc04", short: "GA" },
  { id: "airtable", name: "Airtable", description: "Basis data ringan untuk tim.", category: "Produktivitas", color: "#18bfff", short: "AT" },
  { id: "hubspot", name: "HubSpot", description: "Catat prospek dan pipeline penjualan.", category: "Produktivitas", color: "#ff7a59", short: "HS" },
  { id: "supabase", name: "Supabase", description: "Database dan autentikasi untuk aplikasi.", category: "Developer", color: "#3ecf8e", short: "SB" },
];

/* ============================== PRICING ============================== */

export type Plan = {
  id: string;
  name: string;
  monthly: number | null;
  description: string;
  features: string[];
  note: string;
  highlight?: boolean;
};

export const plans: Plan[] = [
  {
    id: "starter",
    name: "Starter",
    monthly: 149000,
    description: "Untuk mulai mencoba agen AI di bisnis kecil.",
    features: [
      "Akses 12 agen AI inti",
      "Studio Gambar & Video",
      "AI Drive 5 GB",
      "3 konektor aktif",
      "2.000 kredit AI per bulan",
    ],
    note: "Cocok untuk UMKM",
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 399000,
    description: "Untuk tim yang ingin otomasi jalan setiap hari.",
    features: [
      "Semua fitur Starter",
      "Studio Kampanye & Sinema",
      "Papan Ide + Integrasi & CLI",
      "Konektor tanpa batas",
      "10.000 kredit AI per bulan",
      "Support prioritas via chat",
    ],
    note: "Paling banyak dipilih",
    highlight: true,
  },
  {
    id: "bisnis",
    name: "Bisnis",
    monthly: null,
    description: "Otomasi tanpa batas dengan pendampingan khusus.",
    features: [
      "Agen AI kustom",
      "Akses API penuh",
      "Workflow & otomasi tanpa batas",
      "Pendampingan implementasi",
    ],
    note: "Hubungi tim kami",
  },
];

/* ============================== FAQ ============================== */

export const faqs = [
  {
    q: "Apa itu agen AI?",
    a: "Agen AI adalah agent dengan peran yang jelas, misalnya riset pasar, penulis konten, atau CS. Masing-masing punya keahlian, gaya kerja, dan bisa disambungkan ke tools yang kamu pakai.",
  },
  {
    q: "Apa bedanya dengan chatbot biasa?",
    a: "Chatbot menjawab pertanyaan. Agen AI mengerjakan tugas: menyusun kampanye, menulis SOP, memberi penilaian terstruktur, dan bisa dirangkai menjadi workflow yang berjalan otomatis.",
  },
  {
    q: "Apakah bisa disambungkan ke tools yang sudah saya pakai?",
    a: "Bisa. Lewat menu MCP kamu bisa menyambungkan Google Drive, Gmail, Sheets, Notion, Slack, WhatsApp Business, marketplace, sampai akun iklan.",
  },
  {
    q: "Apakah data bisnis saya aman?",
    a: "Data dienkripsi saat dikirim dan disimpan, akses dibatasi per workspace, dan kamu bisa mencabut koneksi kapan saja dari halaman MCP.",
  },
  {
    q: "Berapa lama sampai bisa dipakai?",
    a: "Kurang dari lima menit. Buat akun, pilih agen AI, lalu beri tugas pertama. Tidak perlu bisa coding.",
  },
  {
    q: "Apakah agen AI menggantikan karyawan manusia?",
    a: "Tidak. Agen AI mengambil pekerjaan berulang supaya timmu bisa fokus ke keputusan, hubungan dengan pelanggan, dan kreativitas.",
  },
  {
    q: "Bagaimana sistem kreditnya?",
    a: "Setiap paket mendapat kredit bulanan. Chat dengan agent memakai kredit kecil, sedangkan generate gambar dan video memakai kredit lebih besar sesuai model.",
  },
  {
    q: "Bisakah saya berhenti berlangganan kapan saja?",
    a: "Bisa. Paket tetap aktif sampai akhir periode tagihan dan data workspace tetap bisa kamu unduh.",
  },
];

/* ============================== TESTIMONIALS (contoh) ============================== */

export const testimonials = [
  {
    quote:
      "Dulu tiap pagi saya habis dua jam untuk balas chat dan bikin caption. Sekarang Sari dan Kiki yang pegang, saya tinggal cek dan kirim.",
    name: "Rahma",
    image: "/images/testimoni/rahma.jpg",
    role: "Pemilik toko hijab online",
    colors: ["#ff8a1f", "#3b6dff"] as [string, string],
  },
  {
    quote:
      "Sekar bantu kami membaca arus kas mingguan. Keputusan restock jadi berdasarkan angka, bukan feeling lagi.",
    name: "Dimas",
    image: "/images/testimoni/dimas.jpg",
    role: "Operasional kedai kopi",
    colors: ["#ffac0a", "#ff5f1f"] as [string, string],
  },
  {
    quote:
      "Satu prompt di Studio Kampanye langsung jadi rencana kampanye lengkap. Tim kecil kami terasa seperti punya agensi sendiri.",
    name: "Nadia",
    image: "/images/testimoni/nadia.jpg",
    role: "Marketing lead brand skincare",
    colors: ["#7da4ff", "#b06bff"] as [string, string],
  },
];
