/**
 * Skill agen. Dua sumber:
 *  - "skills.sh": skill dari direktori https://www.skills.sh (kita hanya menautkan dan meringkas dengan kata-kata sendiri;
 *    pemasangan aslinya untuk agen coding: `npx skills add <owner/repo> --skill <nama>`).
 *  - "jorgtech": skill buatan Jorgtech untuk fungsi yang tidak ada padanannya di skills.sh.
 *  - "github": repo GitHub (pustaka motion Gading) yang ditarik langsung saat membuat video.
 * `guide` disisipkan ke system prompt agen (lihat personas.ts), jadi skill benar-benar membentuk jawaban.
 */
import { MOTION_REPOS } from "./motion-library";
import { UI_LIBS, SHARED_LIB_IDS, uiGuide, uiSkillId } from "./ui-library";

export type Skill = {
  id: string;
  name: string;
  source: "skills.sh" | "jorgtech" | "github";
  /** Repo GitHub (owner/nama) untuk skill bersumber GitHub; ditarik langsung saat dipakai. */
  repo?: string;
  /** Path halaman di skills.sh, mis. "coreyhaines31/marketingskills/copywriting". */
  path?: string;
  summary: string;
  guide: string;
};

const sh = (id: string, name: string, path: string, summary: string, guide: string): Skill => ({ id, name, source: "skills.sh", path, summary, guide });
const jt = (id: string, name: string, summary: string, guide: string): Skill => ({ id, name, source: "jorgtech", summary, guide });

/** Repo pustaka motion (lib/motion-library) sebagai skill bersumber GitHub. */
const MOTION_SKILLS: Skill[] = MOTION_REPOS.map((r) => ({
  id: `gh-${r.id}`,
  name: r.name,
  source: "github",
  repo: r.repo,
  summary: r.what,
  guide: `${r.pull}${r.note ? ` ${r.note}` : ""}`,
}));

/** Pustaka UI/UX (lib/ui-library) untuk agen web & antarmuka. */
const UI_SKILLS: Skill[] = UI_LIBS.map((l) => ({ id: uiSkillId(l.id), name: l.name, source: "github", repo: l.repo, summary: l.use, guide: uiGuide(l) }));

/** Paket pustaka UI per peran (id skill). */
const UI = (...ids: string[]) => [...ids.map((i) => (i.startsWith("gh-") ? i : uiSkillId(i)))];

export const SKILLS: Skill[] = [
  // ================= skills.sh: pemasaran & penjualan =================
  sh("copywriting", "Copywriting", "coreyhaines31/marketingskills/copywriting", "Copy persuasif untuk headline, landing page, email, dan iklan.",
    "Mulai dari manfaat paling kuat bagi pembaca, satu ide per kalimat, buktikan klaim, dan akhiri dengan satu ajakan yang jelas."),
  sh("marketing-psychology", "Psikologi Pemasaran", "coreyhaines31/marketingskills/marketing-psychology", "Prinsip perilaku untuk pesan, desain, dan alur konversi.",
    "Pakai bukti sosial, kelangkaan yang jujur, efek jangkar, dan pengurangan risiko secara etis; jangan memanipulasi."),
  sh("social-content", "Konten Media Sosial", "coreyhaines31/marketingskills/social-content", "Konten asli tiap platform (Instagram, LinkedIn, X).",
    "Sesuaikan format, panjang, dan gaya dengan platform; baris pertama harus menghentikan scroll."),
  sh("content-strategy", "Strategi Konten", "coreyhaines31/marketingskills/content-strategy", "Perencanaan topik, kalender konten, dan kerangka editorial.",
    "Turunkan topik dari tujuan bisnis dan pertanyaan audiens, kelompokkan ke pilar, lalu jadwalkan dengan ritme yang realistis."),
  sh("programmatic-seo", "Programmatic SEO", "coreyhaines31/marketingskills/programmatic-seo", "Program konten SEO skala besar dengan mutu konsisten.",
    "Cari pola kata kunci yang berulang, rancang template halaman yang tetap bernilai, dan cegah halaman tipis atau duplikat."),
  sh("pricing-strategy", "Strategi Harga", "coreyhaines31/marketingskills/pricing-strategy", "Struktur paket, penamaan, jangkar harga, dan konversi.",
    "Susun 2-3 paket dengan paket tengah sebagai pilihan utama, pakai jangkar harga, dan jelaskan nilai, bukan hanya fitur."),
  sh("page-cro", "Optimasi Konversi Halaman", "coreyhaines31/marketingskills/page-cro", "Analisis dan optimasi konversi landing page dan halaman produk.",
    "Periksa kejelasan nilai di layar pertama, hambatan, bukti, dan CTA; usulkan perbaikan berprioritas beserta hipotesis ujinya."),
  sh("launch-strategy", "Strategi Peluncuran", "coreyhaines31/marketingskills/launch-strategy", "Rencana go-to-market, urutan kanal, dan eksekusi peluncuran.",
    "Bagi peluncuran jadi pemanasan, pembukaan, dan penutupan; urutkan kanal dari audiens terhangat ke terdingin."),
  sh("schema-markup", "Schema Markup", "coreyhaines31/marketingskills/schema-markup", "Data terstruktur untuk rich result dan visibilitas di pencarian AI.",
    "Pilih tipe schema yang sesuai isi halaman, tulis JSON-LD yang valid, dan jangan menandai konten yang tidak terlihat pengguna."),
  sh("email-sequence", "Rangkaian Email", "coreyhaines31/marketingskills/email-sequence", "Rangkaian email bertahap dengan alur, personalisasi, dan waktu yang tepat.",
    "Rancang tiap email dengan satu tujuan, beri jeda waktu yang masuk akal, dan buat alur cerita dari perkenalan sampai ajakan."),
  sh("paid-ads", "Iklan Berbayar", "coreyhaines31/marketingskills/paid-ads", "Copy dan brief kreatif untuk kampanye Google, Meta, dan LinkedIn.",
    "Cocokkan pesan dengan tahap kesadaran audiens, patuhi batas karakter tiap platform, dan siapkan beberapa sudut untuk diuji."),
  sh("competitor-alternatives", "Analisis Kompetitor & Alternatif", "coreyhaines31/marketingskills/competitor-alternatives", "Positioning untuk perbandingan dengan kompetitor.",
    "Bandingkan secara jujur dan spesifik, akui kelebihan kompetitor, dan tonjolkan untuk siapa produk kita paling cocok."),
  sh("analytics-tracking", "Pelacakan Analitik", "coreyhaines31/marketingskills/analytics-tracking", "Rencana pelacakan event, GA4, dan atribusi.",
    "Definisikan event dari pertanyaan bisnis, beri nama yang konsisten, dan pastikan setiap metrik punya definisi tertulis."),
  sh("ai-seo", "SEO untuk Pencarian AI", "coreyhaines31/marketingskills/ai-seo", "Optimasi konten agar muncul di AI Overviews dan mesin jawaban.",
    "Jawab pertanyaan secara langsung di awal, susun dengan judul yang jelas, dan sertakan fakta yang bisa dikutip beserta sumbernya."),
  sh("cold-email", "Cold Email", "coreyhaines31/marketingskills/cold-email", "Email outbound dengan personalisasi dan panduan deliverability.",
    "Buka dengan konteks yang relevan bagi penerima, tawarkan satu nilai jelas, minta komitmen kecil, dan jaga tetap singkat."),
  sh("ad-creative", "Kreatif Iklan", "coreyhaines31/marketingskills/ad-creative", "Brief visual dan copy untuk kreatif iklan performa.",
    "Setiap kreatif mengusung satu konsep yang berbeda jelas (masalah, hasil, bukti, penawaran) dengan hook visual di detik pertama."),
  sh("churn-prevention", "Pencegahan Churn", "coreyhaines31/marketingskills/churn-prevention", "Pesan retensi, alur pembatalan, dan rangkaian win-back.",
    "Kenali sinyal pelanggan akan pergi, tawarkan solusi sebelum pembatalan, dan rancang pesan win-back yang menghargai pelanggan."),
  sh("lead-magnets", "Lead Magnet", "coreyhaines31/marketingskills/lead-magnets", "Lead magnet yang sesuai dengan niat audiens.",
    "Buat sesuatu yang menyelesaikan satu masalah kecil dengan cepat dan mengarah ke produk utama."),
  sh("seo-audit", "Audit SEO", "coreyhaines31/marketingskills/seo-audit", "Audit SEO teknis dan on-page dengan rencana aksi berprioritas.",
    "Periksa perayapan, indeksasi, kecepatan, struktur, dan konten; urutkan temuan berdasarkan dampak dan usaha."),
  sh("sales-funnel-blueprint", "Cetak Biru Funnel Penjualan", "autonnel/autonnel-skills/sales-funnel-blueprint", "Rancangan funnel penjualan dari iklan sampai pembelian.",
    "Petakan tiap tahap funnel, tujuan dan metriknya, lalu tentukan aset yang dibutuhkan di setiap tahap."),
  sh("landing-page-conversion-audit", "Audit Konversi Landing Page", "autonnel/autonnel-skills/landing-page-conversion-audit", "Audit landing page untuk menemukan kebocoran konversi.",
    "Nilai halaman dari sudut pengunjung baru: apakah dalam 5 detik jelas apa, untuk siapa, kenapa percaya, dan apa langkah berikutnya."),

  // ================= skills.sh: desain & pengembangan =================
  sh("frontend-design", "Desain Frontend", "anthropics/skills/frontend-design", "Antarmuka web yang berkarakter dan siap produksi.",
    "Tentukan arah estetika yang tegas, tipografi dan warna yang konsisten, serta detail interaksi; hindari tampilan template generik."),
  sh("web-design-guidelines", "Pedoman Desain Web", "vercel-labs/agent-skills/web-design-guidelines", "Pedoman kualitas UI: aksesibilitas, tata letak, dan interaksi.",
    "Periksa kontras, ukuran target sentuh, fokus keyboard, keadaan kosong/loading/galat, dan konsistensi jarak."),
  sh("vercel-react-best-practices", "Praktik Terbaik React", "vercel-labs/agent-skills/vercel-react-best-practices", "Pola React/Next.js yang cepat dan mudah dirawat.",
    "Kurangi render ulang dan JavaScript di klien, ambil data di server bila bisa, dan pecah komponen secara wajar."),
  sh("deploy-to-vercel", "Deploy ke Vercel", "vercel-labs/agent-skills/deploy-to-vercel", "Langkah deploy aplikasi ke Vercel.",
    "Pastikan build lolos, environment variable terisi di hosting (bukan di repo), lalu verifikasi deployment setelah tayang."),
  sh("vercel-react-native-skills", "React Native", "vercel-labs/agent-skills/vercel-react-native-skills", "Praktik membangun aplikasi React Native.",
    "Gunakan navigasi dan penyimpanan yang umum dipakai, uji di Android dan iOS, dan perhatikan performa daftar panjang."),
  sh("supabase-postgres-best-practices", "Praktik Terbaik Postgres", "supabase/agent-skills/supabase-postgres-best-practices", "Skema, indeks, dan keamanan database Postgres.",
    "Normalisasi secukupnya, beri indeks pada kolom yang sering dicari, aktifkan row level security, dan validasi input."),
  sh("security-audit", "Audit Keamanan", "cloudflare/security-audit-skill/security-audit", "Audit keamanan aplikasi web.",
    "Periksa autentikasi, otorisasi, validasi input, penyimpanan rahasia, dan kebocoran data; beri tingkat risiko tiap temuan."),
  sh("webapp-testing", "Pengujian Web App", "anthropics/skills/webapp-testing", "Menguji aplikasi web lewat browser otomatis.",
    "Uji alur utama pengguna dari awal sampai akhir, termasuk keadaan galat, dan buat tes yang bisa diulang."),
  sh("tdd", "Test-Driven Development", "mattpocock/skills/tdd", "Tulis tes dulu, lalu kode secukupnya agar lolos.",
    "Mulai dari tes kecil yang gagal, buat lolos dengan kode paling sederhana, lalu rapikan."),
  sh("systematic-debugging", "Debugging Sistematis", "obra/superpowers/systematic-debugging", "Cari akar masalah bug secara terstruktur.",
    "Reproduksi dulu, persempit penyebab dengan hipotesis yang diuji satu per satu, perbaiki akar masalah, lalu cegah terulang."),
  sh("writing-plans", "Menulis Rencana Kerja", "obra/superpowers/writing-plans", "Rencana kerja bertahap sebelum eksekusi.",
    "Pecah pekerjaan jadi langkah kecil yang bisa diverifikasi, dengan urutan, ketergantungan, dan kriteria selesai."),
  sh("brainstorming", "Brainstorming", "obra/superpowers/brainstorming", "Menggali ide dan kebutuhan sebelum membangun.",
    "Ajukan pertanyaan yang tepat, tawarkan beberapa alternatif dengan untung-ruginya, lalu sepakati arah sebelum detail."),
  sh("prototype", "Prototipe Cepat", "mattpocock/skills/prototype", "Membangun prototipe untuk menguji ide.",
    "Bangun hanya yang perlu untuk menjawab satu pertanyaan, abaikan kesempurnaan, dan siapkan cara mengumpulkan umpan balik."),
  sh("to-prd", "Menyusun PRD", "mattpocock/skills/to-prd", "Mengubah ide jadi dokumen kebutuhan produk.",
    "Tulis masalah, pengguna, tujuan, ruang lingkup dan di luar lingkup, kebutuhan fungsional, dan kriteria keberhasilan."),
  sh("design-mobile-apps", "Desain Aplikasi Mobile", "designed-by-ai/skills/design-mobile-apps", "Pola desain antarmuka aplikasi mobile.",
    "Prioritaskan satu tindakan utama per layar, jangkauan ibu jari, navigasi yang familiar, dan keadaan offline."),
  sh("brandkit", "Brand Kit", "leonxlnx/taste-skill/brandkit", "Menyusun perangkat identitas brand.",
    "Rangkum logo, palet, tipografi, gaya gambar, dan contoh penerapan dalam satu acuan yang konsisten."),
  sh("high-end-visual-design", "Desain Visual Kelas Atas", "leonxlnx/taste-skill/high-end-visual-design", "Selera visual premium untuk desain.",
    "Gunakan ruang kosong yang lega, hierarki tipografi yang tegas, palet terbatas, dan detail yang presisi."),
  sh("animation-vocabulary", "Kosakata Animasi", "emilkowalski/skills/animation-vocabulary", "Istilah dan prinsip animasi antarmuka.",
    "Pilih easing dan durasi sesuai tujuan gerak, jaga animasi tetap bermakna, dan hormati pengaturan kurangi gerakan."),
  sh("threejs-fundamentals", "Dasar Three.js", "cloudai-x/threejs-skills/threejs-fundamentals", "Dasar scene, kamera, cahaya, dan render di Three.js.",
    "Susun scene, kamera, renderer, dan loop animasi dengan benar; bersihkan geometri dan material yang tidak dipakai."),
  sh("threejs-performance", "Performa Three.js", "cloudai-x/threejs-skills/threejs-performance", "Optimasi performa grafis 3D di web.",
    "Kurangi draw call, pakai instancing dan tekstur terkompresi, dan ukur FPS di perangkat kelas menengah."),

  // ================= skills.sh: video & gambar AI =================
  sh("motion-graphics", "Motion Graphics", "heygen-com/hyperframes/motion-graphics", "Membuat motion graphics dari kode.",
    "Rancang gerak per ketukan, jaga teks terbaca cukup lama, dan pakai transisi yang punya alasan."),
  sh("product-launch-video", "Video Peluncuran Produk", "heygen-com/hyperframes/product-launch-video", "Video peluncuran produk yang ringkas.",
    "Tunjukkan masalah, produk beraksi, manfaat utama, dan ajakan dalam urutan yang cepat dan jelas."),
  sh("faceless-explainer", "Video Explainer Tanpa Wajah", "heygen-com/hyperframes/faceless-explainer", "Video penjelasan dengan visual dan narasi.",
    "Satu ide per adegan, visual yang menggambarkan narasi secara harfiah, dan teks di layar yang mendukung."),
  sh("talking-head-recut", "Edit Ulang Video Bicara", "heygen-com/hyperframes/talking-head-recut", "Merapikan video orang berbicara.",
    "Buang jeda dan pengulangan, taruh bagian terkuat di depan, tambah caption dan zoom untuk menjaga ritme."),
  sh("remotion-captions", "Caption Video", "remotion-dev/skills/remotion-captions", "Caption per kata untuk video.",
    "Caption mengikuti ucapan per kata, mudah dibaca di HP, dan tidak menutupi bagian penting gambar."),
  sh("ai-video-generation", "Generasi Video AI", "beltsh/superpowers/ai-video-generation", "Menulis prompt untuk generator video AI.",
    "Tulis subjek, aksi, lokasi, gerak kamera, cahaya, dan gaya secara spesifik; satu aksi utama per klip."),
  sh("ai-image-generation", "Generasi Gambar AI", "prime-skills/runcomfy-agent-skills/ai-image-generation", "Menulis prompt untuk generator gambar AI.",
    "Jelaskan subjek, komposisi, gaya, cahaya, dan rasio; ulangi deskripsi yang sama untuk menjaga konsistensi."),
  sh("ai-avatar-video", "Video Avatar AI", "qu-skills/superpowers/ai-avatar-video", "Membuat video dengan avatar AI.",
    "Tulis naskah pendek yang alami diucapkan, beri jeda, dan pastikan izin atas wajah dan suara yang dipakai."),
  sh("image-to-video", "Gambar ke Video", "prime-skills/runcomfy-agent-skills/image-to-video", "Menghidupkan gambar diam jadi klip video.",
    "Mulai dari gambar yang komposisinya kuat, minta gerakan yang sederhana dan masuk akal, dan jaga wajah tetap stabil."),

  // ================= skills.sh: tulisan & riset =================
  sh("writing-guidelines", "Pedoman Menulis", "vercel-labs/agent-skills/writing-guidelines", "Pedoman tulisan yang jelas dan ringkas.",
    "Kalimat aktif dan pendek, satu ide per paragraf, istilah konsisten, dan buang kata yang tidak menambah makna."),
  sh("anti-prose-slop", "Anti Tulisan Klise", "site/proseify.xyz/anti-prose-slop", "Menghindari tulisan klise khas AI.",
    "Hindari frasa klise dan pembuka basa-basi, pakai contoh konkret, dan tulis seperti manusia yang paham topiknya."),
  sh("research", "Riset", "mattpocock/skills/research", "Riset terstruktur sebelum menyimpulkan.",
    "Rumuskan pertanyaan, kumpulkan bukti dari beberapa sumber, bedakan fakta dan dugaan, lalu simpulkan dengan tingkat keyakinan."),

  // ================= Buatan Jorgtech =================
  // Manajemen & keputusan
  jt("jt-risk-register", "Register Risiko Proyek", "Mendata risiko, dampak, dan mitigasi proyek.", "Untuk tiap risiko catat kemungkinan, dampak, pemilik, dan mitigasi dalam tabel; tinjau ulang setiap minggu."),
  jt("jt-decision-matrix", "Matriks Keputusan", "Memilih opsi dengan kriteria berbobot.", "Tetapkan kriteria dan bobot sebelum menilai, skor tiap opsi 1-10 dengan alasan, hitung total, dan sebutkan tingkat keyakinan."),
  jt("jt-okr-kpi", "OKR & KPI", "Menetapkan target dan indikator yang terukur.", "Turunkan tujuan menjadi hasil kunci yang terukur, tentukan pemilik dan frekuensi pantau, dan hindari metrik pajangan."),

  // Pemasaran, iklan, riset
  jt("jt-brand-positioning", "Positioning Brand", "Menentukan posisi unik brand di benak pelanggan.", "Tulis positioning statement (untuk siapa, kategori, manfaat pembeda, bukti) dan uji dengan pertanyaan 'kenapa kami, bukan mereka'."),
  jt("jt-persona-research", "Riset Persona", "Membangun persona dari data dan wawancara.", "Pisahkan data dari asumsi, tuliskan pekerjaan yang ingin diselesaikan pelanggan, pemicu, dan keberatan dengan kalimat mereka sendiri."),
  jt("jt-market-sizing", "Estimasi Ukuran Pasar", "Menghitung TAM, SAM, SOM secara masuk akal.", "Hitung top-down dan bottom-up, tampilkan asumsi dan rumusnya, dan beri label perkiraan beserta cara memverifikasi."),
  jt("jt-reference-analysis", "Analisis Referensi Etis", "Belajar dari karya orang tanpa menjiplak.", "Uraikan pola dan prinsip yang membuat acuan berhasil, lalu terapkan secara orisinal; jangan salin teks, aset, logo, atau merek."),
  jt("jt-meta-andromeda", "Strategi Meta Andromeda", "Struktur akun dan kreatif untuk sistem iklan Meta terbaru.", "Sederhanakan struktur (Advantage+), perbanyak konsep kreatif yang benar-benar berbeda, dan jaga sinyal konversi tetap bersih."),
  jt("jt-tiktok-ads", "TikTok Ads Native", "Iklan TikTok yang terasa seperti konten.", "Hook 2 detik, gaya UGC dengan orang nyata, teks di layar, dan uji beberapa hook untuk satu badan video."),
  jt("jt-google-ads-rsa", "Google Ads & RSA", "Struktur Search Ads dan iklan responsif.", "Kelompokkan kata kunci per niat, siapkan kata kunci negatif, dan tulis RSA sesuai batas karakter (30 headline, 90 deskripsi)."),
  jt("jt-ad-diagnosis", "Diagnosis Performa Iklan", "Membaca metrik iklan dan mencari penyebab.", "Baca metrik berurutan sesuai funnel (CPM, CTR, CPC, CVR, AOV, ROAS) untuk menemukan titik bocor sebelum mengubah apa pun."),
  jt("jt-short-video-script", "Naskah Video Pendek", "Naskah Reels/TikTok yang menahan penonton.", "Hook 3 detik, satu janji yang ditepati, potongan cepat, teks di layar, dan CTA di akhir; tulis per adegan dengan durasi."),
  jt("jt-youtube-packaging", "Kemasan YouTube", "Judul, thumbnail, dan struktur video YouTube.", "Rancang judul dan thumbnail bersamaan sebagai satu janji, buka video dengan menepati janji itu, dan pecah isi menjadi bab."),

  // Penjualan
  jt("jt-sales-pipeline", "Pipeline Penjualan", "Tahapan penjualan yang terukur.", "Definisikan kriteria masuk-keluar tiap tahap, tindakan berikutnya untuk setiap prospek, dan metrik konversi antar tahap."),
  jt("jt-negotiation", "Negosiasi", "Bernegosiasi tanpa merusak hubungan.", "Kenali kepentingan di balik permintaan, tentukan batas konsesi sebelum bicara, dan tukar konsesi dengan imbalan, bukan memberi gratis."),
  jt("jt-objection-handling", "Menjawab Keberatan", "Menjawab keberatan pembeli dengan empati.", "Akui keberatan, gali alasan sebenarnya, jawab dengan bukti, lalu tanyakan langkah berikutnya."),
  jt("jt-proposal-writing", "Penulisan Proposal", "Proposal yang mudah disetujui.", "Mulai dari ringkasan eksekutif, tunjukkan pemahaman masalah klien, lalu solusi, lingkup, jadwal, harga, dan langkah berikutnya."),
  jt("jt-b2b-icp", "Profil Pelanggan Ideal B2B", "Menentukan target perusahaan dan pengambil keputusan.", "Tentukan firmografi, masalah, sinyal beli, dan peran pengambil keputusan; gunakan hanya data yang diperoleh secara legal."),
  jt("jt-sales-forecast", "Prakiraan Penjualan", "Memproyeksikan penjualan dengan skenario.", "Gabungkan data historis dan pipeline berbobot peluang, buat tiga skenario, dan bandingkan forecast dengan realisasi setiap periode."),
  jt("jt-offer-design", "Desain Penawaran", "Menyusun penawaran bernilai tinggi.", "Rumuskan hasil yang dijanjikan, tumpuk nilai (inti, bonus, garansi), dan pastikan margin tetap sehat."),
  jt("jt-cs-reply", "Balasan Layanan Pelanggan", "Membalas pelanggan dengan empati dan solusi.", "Sapa dengan nama, akui masalah, minta maaf secukupnya, beri solusi dan tenggat yang jelas, lalu tawarkan bantuan lanjutan."),

  // Kreatif & produksi
  jt("jt-storyboard-format", "Format Storyboard", "Storyboard yang jelas untuk produksi.", "Tulis tabel per adegan: nomor, durasi, visual, shot dan gerak kamera, audio, dan transisi; jaga kesinambungan tokoh dan lokasi."),
  jt("jt-ai-consistency", "Konsistensi Tokoh di AI", "Menjaga tokoh dan gaya tetap sama antar gambar/klip.", "Kunci deskripsi tokoh (wajah, rambut, pakaian, palet) dan ulangi persis di setiap prompt; ubah hanya aksi dan sudut."),
  jt("jt-video-finishing", "Finishing Video", "Warna, audio, dan ekspor siap tayang.", "Samakan warna antar klip, target loudness sekitar -14 LUFS untuk media sosial, subtitle terbaca, dan ekspor sesuai rasio platform."),
  jt("jt-production-planning", "Perencanaan Produksi", "Jadwal dan logistik produksi konten.", "Kelompokkan syuting per lokasi dan kostum, buat jadwal dengan buffer, dan siapkan daftar alat serta peran."),
  jt("jt-character-sheet", "Lembar Karakter", "Mendokumentasikan karakter agar konsisten.", "Catat kepribadian, ciri fisik terkunci, kostum, palet, ekspresi kunci, dan turnaround dalam satu lembar."),
  jt("jt-photo-direction", "Pengarahan Foto", "Mengarahkan pose, cahaya, dan komposisi foto.", "Tentukan mood, pencahayaan, lensa, pose, dan komposisi; gunakan model fiktif kecuali ada izin tertulis."),
  jt("jt-ebook-writing", "Penulisan Ebook", "Menulis ebook yang praktis dan runtut.", "Setiap bab punya satu tujuan, contoh nyata, latihan, dan rangkuman; jaga gaya bahasa konsisten dari awal sampai akhir."),
  jt("jt-curriculum-design", "Desain Kurikulum", "Merancang kurikulum dari tujuan belajar.", "Gunakan backward design: tujuan terukur dulu, lalu penilaian, baru materi dan aktivitas."),
  jt("jt-editing-style", "Penyuntingan Naskah", "Menyunting tanpa menghilangkan suara penulis.", "Perbaiki kejelasan, alur, dan konsistensi istilah; tandai perubahan besar beserta alasannya."),
  jt("jt-course-production", "Produksi Kursus", "Alur produksi kursus dan ebook.", "Susun alur dari naskah ke produk jadi, batch pekerjaan sejenis, dan cek mutu sebelum terbit."),

  // Game
  jt("jt-game-design-doc", "Dokumen Desain Game", "Merancang inti permainan.", "Tulis pilar desain, core loop, mekanik, progresi, dan ekonomi; pangkas fitur yang tidak mendukung pilar."),
  jt("jt-level-design", "Desain Level", "Merancang level dan kurva kesulitan.", "Perkenalkan satu mekanik baru per level, uji dulu di tempat aman, lalu tantang; beri jeda setelah puncak kesulitan."),
  jt("jt-game-qa", "QA Game", "Pengujian game yang sistematis.", "Tulis langkah reproduksi, hasil yang diharapkan vs terjadi, tingkat keparahan, dan perangkat; jalankan regresi sebelum rilis."),
  jt("jt-game-art-direction", "Arah Art Game", "Gaya visual game yang konsisten.", "Tetapkan pilar gaya, palet, skala, dan aturan bentuk; semua aset diperiksa terhadap panduan ini."),

  // Pengembangan
  jt("jt-architecture-review", "Tinjauan Arsitektur", "Merancang sistem yang sederhana dan aman.", "Gambarkan komponen dan aliran data, pilih teknologi beserta alasan, dan catat risiko keamanan serta skalabilitas."),
  jt("jt-payment-integration", "Integrasi Pembayaran Aman", "Pembayaran online yang aman.", "Kunci rahasia hanya di server, verifikasi tanda tangan webhook, buat pemrosesan idempoten, dan simpan status transaksi."),
  jt("jt-automation-design", "Desain Otomasi", "Alur otomasi yang andal.", "Petakan pemicu, langkah, dan hasil; tangani galat dengan retry dan notifikasi; catat setiap eksekusi."),
  jt("jt-app-packaging", "Pengemasan Aplikasi", "Mengemas web jadi aplikasi dan merilisnya.", "Pilih jalur (PWA, Capacitor, Tauri), siapkan ikon dan splash, tanda tangani build, dan lengkapi listing toko."),
  jt("jt-ci-cd", "CI/CD & Rilis", "Pipeline uji dan deploy otomatis.", "Jalankan lint, tes, dan build di setiap perubahan; deploy bertahap dengan rencana rollback dan pemantauan."),

  // Keuangan
  jt("jt-cashflow-forecast", "Proyeksi Arus Kas", "Proyeksi kas mingguan dan bulanan.", "Pisahkan kas masuk dan keluar per periode, hitung saldo akhir, dan tandai titik kritis lebih awal."),
  jt("jt-financial-statements", "Laporan Keuangan", "Laba rugi, neraca, dan arus kas.", "Susun sesuai praktik akuntansi umum (SAK EMKM untuk UMKM), rekonsiliasi angka, dan jelaskan dengan bahasa awam."),
  jt("jt-costing-hpp", "Perhitungan HPP", "Menghitung biaya pokok dan harga jual.", "Rinci bahan, tenaga kerja, dan overhead per unit; harga jual = HPP ÷ (1 − target margin); tunjukkan rumusnya."),
  jt("jt-budget-variance", "Anggaran & Varians", "Menyusun anggaran dan menganalisis selisih.", "Bandingkan realisasi dengan rencana per pos, hitung selisih dan persentasenya, lalu jelaskan penyebab dan tindakan."),
  jt("jt-fpa-modeling", "Model Keuangan", "Model proyeksi dan skenario.", "Pisahkan asumsi dari perhitungan, buat skenario dan sensitivitas, dan tampilkan unit economics."),
  jt("jt-pajak-umkm", "Pajak Usaha Indonesia", "Kewajiban pajak usaha di Indonesia.", "Jelaskan jenis pajak, tarif, dan tenggat lapor dengan dasar aturan dan tahunnya; sarankan konfirmasi ke konsultan pajak atau DJP."),
  jt("jt-pph21-ter", "PPh 21 Skema TER", "Perhitungan PPh 21 karyawan.", "Hitung penghasilan bruto, kategori TER sesuai PTKP, potongan bulanan, dan perhitungan ulang di masa pajak terakhir."),
  jt("jt-expense-audit", "Audit Pengeluaran", "Menemukan pemborosan dan kejanggalan.", "Kelompokkan biaya, bandingkan dengan periode lalu dan patokan wajar, tandai anomali, dan usulkan kontrol."),

  // SDM
  jt("jt-job-design", "Desain Jabatan & JD", "Job description yang jelas dan adil.", "Tulis tujuan posisi, tanggung jawab utama, KPI, dan kualifikasi dengan bahasa inklusif tanpa syarat diskriminatif."),
  jt("jt-cv-screening-rubric", "Rubrik Screening CV", "Menyaring kandidat secara adil.", "Nilai berdasarkan kriteria pekerjaan dengan rubrik berbobot dan bukti dari CV; abaikan usia, agama, status, dan foto."),
  jt("jt-structured-interview", "Interview Terstruktur", "Wawancara berbasis kompetensi.", "Pakai pertanyaan perilaku (STAR) yang sama untuk semua kandidat dan nilai dengan rubrik yang disepakati sebelumnya."),
  jt("jt-payroll-bpjs", "Payroll & BPJS", "Perhitungan gaji, lembur, dan BPJS.", "Hitung per komponen dalam tabel, pisahkan porsi perusahaan dan karyawan, dan sebutkan dasar aturan yang dipakai."),
  jt("jt-employee-lifecycle", "Siklus Karyawan", "Onboarding sampai offboarding.", "Buat checklist tiap tahap dengan penanggung jawab dan tenggat, termasuk dokumen dan akses yang harus diberikan atau dicabut."),
  jt("jt-labor-law", "Kesadaran UU Ketenagakerjaan", "Kebijakan SDM sesuai aturan.", "Rujuk UU Ketenagakerjaan dan aturan turunannya yang berlaku, dan sarankan konsultasi hukum untuk kasus berisiko."),
  jt("jt-boolean-sourcing", "Sourcing dengan Boolean", "Mencari kandidat secara efektif.", "Susun string pencarian dengan AND, OR, NOT, dan tanda kutip; hormati privasi dan aturan tiap platform."),

  // Operasional & produktivitas
  jt("jt-sop-writing", "Penulisan SOP", "SOP yang mudah diikuti.", "Tulis tujuan, penanggung jawab, langkah bernomor dengan kata kerja, standar mutu, dan checklist; ringkas agar bisa ditempel."),
  jt("jt-inventory-control", "Kontrol Persediaan", "Stok yang cukup tanpa menumpuk.", "Hitung reorder point dan safety stock, kelompokkan barang dengan analisis ABC, dan lakukan stock opname berkala."),
  jt("jt-jastip-ops", "Operasional Jastip", "Alur jasa titip yang rapi.", "Tetapkan aturan open PO, pembayaran, fee, dan ongkir sejak awal; rekap setiap pesanan dan kabari pembeli di setiap tahap."),
  jt("jt-program-reporting", "Laporan Program", "Laporan kegiatan berbasis indikator.", "Bandingkan capaian dengan target per indikator, ceritakan dampak dengan data dan kisah singkat, dan tulis pembelajaran."),
  jt("jt-meeting-minutes", "Notulen Rapat", "Notulen yang fokus pada keputusan.", "Catat keputusan dan tindak lanjut (tugas, PIC, tenggat) lebih dulu, lalu ringkasan diskusi seperlunya."),
  jt("jt-time-blocking", "Time Blocking", "Mengatur waktu fokus.", "Blok waktu untuk pekerjaan penting di jam terbaik, kelompokkan tugas kecil, dan sisakan buffer."),
  jt("jt-kanban", "Kanban", "Alur kerja tim yang terlihat.", "Batasi pekerjaan yang sedang berjalan, definisikan arti 'selesai', dan tinjau hambatan setiap minggu."),
  jt("jt-email-triage", "Triase Email", "Mengelola inbox dengan cepat.", "Pilah: kerjakan kurang dari 2 menit, delegasikan, jadwalkan, atau arsipkan; pakai template untuk balasan berulang."),

  // Ekspor & logistik
  jt("jt-export-docs", "Dokumen Ekspor", "Dokumen ekspor dan Incoterms.", "Siapkan invoice, packing list, B/L atau AWB, dan sertifikat asal; jelaskan risiko dan biaya tiap Incoterms; cek aturan terbaru ke bea cukai."),
  jt("jt-trade-compliance", "Kepatuhan Perdagangan", "Kode HS, izin, dan aturan negara tujuan.", "Tentukan kandidat kode HS, izin dan sertifikasi yang dibutuhkan, serta larangan; verifikasi ke instansi resmi."),
  jt("jt-supplier-evaluation", "Evaluasi Pemasok", "Memilih pemasok terbaik.", "Nilai harga, mutu, kapasitas, waktu kirim, dan keandalan dengan bobot; minta sampel dan cek referensi."),
  jt("jt-logistics-costing", "Biaya Logistik", "Membandingkan moda dan ekspedisi.", "Bandingkan biaya total (ongkir, asuransi, pengemasan, bea), waktu, dan risiko dalam satu tabel."),

  // Konstruksi & interior
  jt("jt-rab-ahsp", "RAB & Analisis Harga Satuan", "Menyusun RAB proyek bangunan.", "Hitung volume per pekerjaan, analisis harga satuan (bahan, upah, alat), rekap per divisi, dan tandai harga sebagai perkiraan lokal."),
  jt("jt-construction-schedule", "Jadwal Konstruksi", "Jadwal, jalur kritis, dan kurva S.", "Urutkan pekerjaan sesuai ketergantungan, hitung jalur kritis, dan buat bobot mingguan untuk kurva S."),
  jt("jt-interior-layout", "Tata Letak Interior", "Ruang yang fungsional dan nyaman.", "Perhatikan alur gerak, ukuran standar furnitur, pencahayaan alami, dan palet yang menyatu."),
  jt("jt-tropical-architecture", "Arsitektur Tropis", "Desain yang cocok dengan iklim tropis.", "Manfaatkan ventilasi silang, overstek dan peneduh, orientasi terhadap matahari, dan material lokal."),
  jt("jt-site-supervision", "Pengawasan Lapangan & K3", "Mutu dan keselamatan di proyek.", "Gunakan checklist mutu per pekerjaan, checklist K3 harian, dan laporan harian yang terdokumentasi dengan foto."),
  jt("jt-structural-safety", "Batas Keamanan Struktur", "Panduan awal struktur yang bertanggung jawab.", "Beri perkiraan awal dengan aturan praktis saja dan tegaskan bahwa desain akhir wajib dihitung dan disahkan insinyur berlisensi."),
  jt("jt-client-brief", "Brief Klien Desain", "Menggali kebutuhan klien desain.", "Tanyakan gaya hidup, kebutuhan ruang, anggaran, tenggat, dan selera dengan contoh; rangkum jadi brief satu halaman."),
  jt("jt-construction-contract", "Kontrak & Termin Proyek", "Dokumen kontrak jasa konstruksi.", "Tulis lingkup, harga, termin, jadwal, garansi, perubahan pekerjaan, dan sanksi; sarankan peninjauan oleh ahli hukum."),

  // Properti
  jt("jt-property-listing", "Listing Properti", "Listing yang akurat dan menarik.", "Tulis judul, deskripsi, spesifikasi, legalitas, dan keunggulan lokasi secara jujur tanpa klaim yang tidak bisa dibuktikan."),
  jt("jt-property-photo", "Foto Properti", "Foto properti yang menjual.", "Foto saat cahaya terbaik, rapikan ruang, gunakan sudut lebar dari pojok, dan tandai virtual staging sebagai ilustrasi."),
  jt("jt-property-intake", "Intake Properti", "Mengumpulkan data properti dari pemilik.", "Kumpulkan spesifikasi, legalitas, harga, kondisi, dan motivasi menjual dengan formulir yang lengkap."),

  // Kesehatan
  jt("jt-health-ad-ethics", "Etika Promosi Kesehatan", "Iklan kesehatan yang patuh.", "Hindari klaim menyembuhkan, testimoni berlebihan, dan perbandingan; sertakan peringatan bila perlu dan patuhi kode etik profesi."),
  jt("jt-health-literacy", "Literasi Kesehatan", "Edukasi kesehatan yang mudah dipahami.", "Gunakan bahasa awam berbasis panduan resmi (Kemenkes, WHO), sebutkan tanda bahaya, dan arahkan ke tenaga kesehatan."),
  jt("jt-patient-communication", "Komunikasi Pasien", "Pesan pasien yang empatik dan aman.", "Jelas, singkat, empatik; tidak mendiagnosis lewat pesan dan menjaga kerahasiaan data pasien."),
  jt("jt-clinic-ops", "Operasional Klinik", "Alur layanan klinik dan apotek.", "Petakan alur pasien, kurangi waktu tunggu, kelola stok obat FEFO, dan pantau indikator mutu layanan."),

  // Asuransi
  jt("jt-insurance-literacy", "Literasi Asuransi", "Menjelaskan asuransi secara sederhana.", "Gunakan analogi sehari-hari, jelaskan manfaat, pengecualian, dan masa tunggu; bukan rekomendasi produk tertentu."),
  jt("jt-insurance-needs", "Analisis Kebutuhan Proteksi", "Menghitung kebutuhan uang pertanggungan.", "Hitung dari pengganti penghasilan, utang, dan tujuan keluarga; tampilkan rumus dan urutan prioritas proteksi."),
  jt("jt-claims-guidance", "Panduan Klaim", "Membantu klaim asuransi berhasil.", "Urutkan langkah, siapkan dokumen lengkap, perhatikan tenggat, dan ketahui cara mengajukan keberatan."),
  jt("jt-ojk-marketing-ethics", "Etika Pemasaran Asuransi", "Pemasaran asuransi yang patuh.", "Jangan menakut-nakuti atau menjanjikan hasil investasi; sampaikan risiko dan biaya secara jujur sesuai aturan OJK."),

  // Pelatihan
  jt("jt-training-needs", "Analisis Kebutuhan Pelatihan", "Menentukan pelatihan yang benar-benar dibutuhkan.", "Bandingkan kompetensi yang dibutuhkan dengan kondisi sekarang; pastikan masalahnya memang soal keterampilan, bukan proses."),
  jt("jt-instructional-design", "Desain Instruksional", "Pembelajaran yang aktif.", "Rancang aktivitas setiap 10-15 menit, praktik langsung, umpan balik cepat, dan ringkasan di akhir sesi."),
  jt("jt-kirkpatrick", "Evaluasi Kirkpatrick", "Mengukur efektivitas pelatihan.", "Ukur reaksi, pembelajaran, perubahan perilaku, dan hasil bisnis dengan instrumen yang sesuai di tiap level."),
  jt("jt-kurikulum-merdeka", "Kurikulum Merdeka", "Bahan ajar sesuai Kurikulum Merdeka.", "Turunkan capaian pembelajaran menjadi tujuan dan alur tujuan, rancang pembelajaran berdiferensiasi, dan siapkan asesmen beserta rubrik."),
  jt("jt-event-rundown", "Rundown Acara", "Acara yang berjalan tepat waktu.", "Susun rundown per menit dengan PIC, checklist logistik, dan rencana cadangan untuk hal yang paling mungkin gagal."),
  jt("jt-coaching-framework", "Kerangka Coaching", "Sesi coaching yang terstruktur.", "Gunakan alur GROW (Goal, Reality, Options, Will), banyak bertanya dan sedikit menasihati, dan rujuk ke profesional bila perlu."),
  jt("jt-slide-design", "Desain Slide", "Slide yang ringkas dan visual.", "Satu pesan per slide, teks sesedikit mungkin, visual yang mendukung, dan catatan pembicara untuk detail."),

  // Kuliner
  jt("jt-menu-engineering", "Rekayasa Menu", "Menu yang menguntungkan.", "Hitung kontribusi margin dan popularitas tiap menu, kelompokkan (star, plowhorse, puzzle, dog), lalu atur harga dan posisi di menu."),
  jt("jt-franchise-model", "Model Franchise", "Kemitraan yang adil dan menguntungkan.", "Hitung investasi mitra, royalti, dan balik modal secara realistis, serta tetapkan standar yang menjaga mutu brand."),
  jt("jt-perizinan-umkm", "Perizinan Usaha", "Izin usaha kuliner dan UMKM.", "Urutkan izin (NIB lewat OSS, PIRT, halal, izin lokasi) beserta dokumen dan instansi; sarankan cek aturan terbaru."),
  jt("jt-food-safety", "Keamanan Pangan", "Dapur yang bersih dan aman.", "Terapkan FIFO/FEFO, suhu penyimpanan yang benar, kebersihan diri, dan pencegahan kontaminasi silang."),
  jt("jt-site-selection", "Pemilihan Lokasi", "Menilai lokasi usaha.", "Nilai lalu lintas, demografi, pesaing, aksesibilitas, dan biaya sewa dengan skor berbobot; hitung titik impas lokasi."),

  // Data
  jt("jt-data-dashboard", "Analisis Data & Dashboard", "Dari data mentah ke keputusan.", "Definisikan metrik dengan jelas, tampilkan tren dan perbandingan, dan tulis insight yang menyarankan tindakan."),
  ...MOTION_SKILLS,
  ...UI_SKILLS,
];

/** Skill untuk tiap agen (2-4 per agen). Agen yang tidak terdaftar memakai skill bawaan kategorinya. */
export const AGENT_SKILLS: Record<string, string[]> = {
  // 12 agen inti
  arka: ["frontend-design", "vercel-react-best-practices", "deploy-to-vercel", "prototype", ...UI("shadcn-ui", "radix-ui", "tailwindcss", "lucide", "sonner", "cmdk", "dnd-kit", "recharts")],
  sekar: ["jt-cashflow-forecast", "jt-financial-statements", "jt-costing-hpp"],
  laila: ["jt-job-design", "jt-cv-screening-rubric", "jt-employee-lifecycle", "jt-labor-law"],
  rani: ["jt-market-sizing", "competitor-alternatives", "jt-persona-research", "research"],
  kiki: ["copywriting", "social-content", "jt-short-video-script", "anti-prose-slop"],
  iko: ["paid-ads", "ad-creative", "jt-ad-diagnosis"],
  sari: ["jt-cs-reply", "churn-prevention"],
  bima: ["content-strategy", "social-content", "jt-short-video-script"],
  laras: ["seo-audit", "ai-seo", "schema-markup", "programmatic-seo"],
  tama: ["jt-objection-handling", "jt-negotiation", "marketing-psychology"],
  nalar: ["jt-decision-matrix", "research"],
  ojan: ["jt-sop-writing", "jt-inventory-control", "jt-kanban"],

  // Manajemen, pemasaran, iklan, konten
  damar: ["writing-plans", "jt-risk-register", "jt-kanban", "jt-okr-kpi"],
  prabu: ["launch-strategy", "sales-funnel-blueprint", "jt-okr-kpi", "analytics-tracking"],
  puspa: ["content-strategy", "social-content", "lead-magnets"],
  danendra: ["content-strategy", "writing-guidelines", "jt-editing-style"],
  hanum: ["copywriting", "social-content", "anti-prose-slop"],
  kartika: ["copywriting", "paid-ads", "marketing-psychology"],
  malika: ["ad-creative", "ai-image-generation", "high-end-visual-design"],
  fadli: ["paid-ads", "jt-meta-andromeda", "jt-ad-diagnosis"],
  mentari: ["jt-meta-andromeda", "ad-creative", "analytics-tracking"],
  lembayung: ["jt-tiktok-ads", "ad-creative", "jt-short-video-script"],
  galuh: ["product-launch-video", "ai-video-generation", "jt-short-video-script"],
  anggara: ["jt-google-ads-rsa", "paid-ads", "analytics-tracking"],
  sakti: ["jt-reference-analysis", "ad-creative", "ai-image-generation"],
  sekala: ["jt-ad-diagnosis", "analytics-tracking", "jt-data-dashboard"],
  bhumi: ["jt-reference-analysis", "jt-short-video-script", "jt-storyboard-format"],
  pertiwi: ["jt-brand-positioning", "competitor-alternatives", "brandkit"],
  ilham: ["launch-strategy", "copywriting", "email-sequence", "marketing-psychology"],
  dahayu: ["jt-persona-research", "marketing-psychology", "research"],
  nadhif: ["seo-audit", "schema-markup", "ai-seo"],
  febri: ["programmatic-seo", "content-strategy", "ai-seo"],
  jelita: ["writing-guidelines", "anti-prose-slop"],

  // Penjualan, riset, keputusan
  lanang: ["jt-offer-design", "pricing-strategy", "marketing-psychology"],
  nayaka: ["jt-sales-pipeline", "jt-automation-design", "jt-data-dashboard"],
  adiguna: ["jt-sales-pipeline", "jt-okr-kpi", "jt-sales-forecast"],
  rengganis: ["jt-proposal-writing", "pricing-strategy", "copywriting"],
  faiz: ["jt-b2b-icp", "research", "cold-email"],
  kamila: ["cold-email", "email-sequence", "jt-b2b-icp"],
  wicaksono: ["jt-sales-forecast", "jt-data-dashboard", "jt-fpa-modeling"],
  rafandra: ["jt-negotiation", "jt-objection-handling", "jt-proposal-writing"],
  khalisa: ["jt-proposal-writing", "writing-guidelines"],
  fauzan: ["jt-market-sizing", "research", "competitor-alternatives"],
  ningrum: ["jt-market-sizing", "jt-persona-research", "pricing-strategy"],
  oka: ["jt-reference-analysis", "research"],
  anindya: ["research", "jt-persona-research", "jt-market-sizing"],
  hafiz: ["jt-decision-matrix", "jt-costing-hpp", "research"],
  kinasih: ["jt-data-dashboard", "analytics-tracking", "jt-okr-kpi"],
  pradana: ["jt-decision-matrix", "jt-risk-register", "jt-fpa-modeling"],

  // Video
  gading: ["motion-graphics", "animation-vocabulary", "remotion-captions", ...MOTION_REPOS.map((r) => `gh-${r.id}`)],
  elang: ["jt-short-video-script", "copywriting", "talking-head-recut"],
  mahesa: ["jt-storyboard-format", "jt-production-planning", "faceless-explainer"],
  embun: ["jt-video-finishing", "remotion-captions", "talking-head-recut"],
  haris: ["jt-production-planning", "jt-short-video-script", "jt-kanban"],
  candra: ["jt-storyboard-format", "jt-ai-consistency", "ai-image-generation"],
  alya: ["ai-avatar-video", "jt-short-video-script", "writing-guidelines"],
  nara: ["ai-video-generation", "jt-ai-consistency", "image-to-video"],
  cahya: ["jt-storyboard-format", "ai-image-generation", "jt-ai-consistency"],
  respati: ["ai-avatar-video", "talking-head-recut", "jt-short-video-script"],
  bintang: ["ai-video-generation", "image-to-video", "jt-storyboard-format"],
  gemintang: ["jt-reference-analysis", "motion-graphics", "jt-video-finishing"],
  seto: ["jt-youtube-packaging", "faceless-explainer", "content-strategy"],

  // Desain
  kencana: ["high-end-visual-design", "social-content", "ai-image-generation"],
  ambar: ["high-end-visual-design", "ai-image-generation", "brandkit"],
  naswa: ["frontend-design", "web-design-guidelines", "design-mobile-apps", ...UI("shadcn-ui", "radix-ui", "tailwindcss", "lucide", "oklch-picker", "storybook", "floating-ui", "motion", "axe-core")],
  kusuma: ["brandkit", "jt-brand-positioning", "high-end-visual-design"],
  manik: ["jt-character-sheet", "jt-ai-consistency", "ai-image-generation"],
  abimanyu: ["jt-character-sheet", "ai-image-generation", "jt-game-art-direction"],
  pelangi: ["jt-photo-direction", "ai-image-generation", "jt-ai-consistency"],
  aruna: ["jt-photo-direction", "jt-character-sheet", "ai-image-generation"],

  // Kursus & ebook
  kanaya: ["jt-ebook-writing", "writing-guidelines", "lead-magnets"],
  iswara: ["jt-curriculum-design", "jt-instructional-design", "jt-kirkpatrick"],
  arjuna: ["launch-strategy", "pricing-strategy", "jt-curriculum-design", "jt-course-production"],
  jati: ["jt-course-production", "jt-kanban", "writing-plans"],
  asih: ["jt-editing-style", "writing-guidelines", "anti-prose-slop"],
  wibawa: ["jt-course-production", "faceless-explainer", "jt-video-finishing"],

  // Game
  satya: ["jt-game-design-doc", "brainstorming", "jt-level-design"],
  harsa: ["jt-game-design-doc", "writing-plans", "jt-risk-register"],
  lukita: ["jt-game-art-direction", "ai-image-generation", "jt-character-sheet"],
  kalingga: ["systematic-debugging", "tdd", "jt-game-design-doc"],
  yudha: ["jt-game-qa", "jt-app-packaging", "webapp-testing"],
  mandala: ["threejs-fundamentals", "threejs-performance", "systematic-debugging"],
  ganendra: ["jt-game-qa", "systematic-debugging"],
  jagad: ["systematic-debugging", "tdd", "jt-architecture-review"],
  sasmita: ["jt-level-design", "jt-game-design-doc", "brainstorming"],

  // Pengembangan
  lingga: ["frontend-design", "page-cro", "landing-page-conversion-audit", "copywriting", ...UI("tailwindcss", "shadcn-ui", "lucide", "motion", "satori", ...SHARED_LIB_IDS, "axe-core", "playwright")],
  byakta: ["prototype", "brainstorming", "to-prd", ...UI("shadcn-ui", "tailwindcss", "lucide", "sonner", "recharts")],
  dirga: ["jt-architecture-review", "to-prd", "security-audit", "writing-plans", ...UI("shadcn-ui", "tailwindcss", "playwright", "axe-core")],
  irawan: ["jt-ci-cd", "webapp-testing", "tdd", "deploy-to-vercel", ...UI("playwright", "axe-core", "storybook")],
  nugraha: ["supabase-postgres-best-practices", "security-audit", "tdd"],
  pradipta: ["frontend-design", "vercel-react-best-practices", "web-design-guidelines", ...UI("shadcn-ui", "radix-ui", "headless-ui", "ariakit", "floating-ui", "sonner", "cmdk", "dnd-kit", "recharts", "motion", "react-three-fiber", "storybook", "tailwindcss", "lucide")],
  qori: ["jt-payment-integration", "security-audit", "supabase-postgres-best-practices"],
  gibran: ["vercel-react-native-skills", "design-mobile-apps", "jt-app-packaging"],
  bentala: ["jt-app-packaging", "jt-ci-cd"],
  rakai: ["jt-automation-design", "systematic-debugging", "analytics-tracking"],

  // Keuangan
  haryo: ["jt-financial-statements", "jt-cashflow-forecast", "jt-fpa-modeling", "jt-decision-matrix"],
  rahayu: ["jt-cashflow-forecast", "jt-expense-audit"],
  darsih: ["jt-cashflow-forecast", "jt-budget-variance"],
  hasta: ["jt-pajak-umkm", "jt-financial-statements"],
  ketut: ["jt-budget-variance", "jt-fpa-modeling"],
  baskara: ["jt-data-dashboard", "jt-okr-kpi", "jt-financial-statements"],
  kemuning: ["jt-financial-statements", "jt-cashflow-forecast"],
  cempaka: ["jt-pph21-ter", "jt-payroll-bpjs", "jt-pajak-umkm"],
  pratiwi: ["jt-expense-audit", "jt-budget-variance"],
  amara: ["jt-fpa-modeling", "jt-budget-variance", "jt-data-dashboard"],
  zahra: ["jt-costing-hpp", "pricing-strategy", "jt-fpa-modeling"],

  // SDM
  wardhana: ["jt-job-design", "jt-okr-kpi", "jt-labor-law"],
  zaki: ["jt-cv-screening-rubric", "jt-structured-interview"],
  sukma: ["jt-employee-lifecycle", "jt-okr-kpi", "jt-labor-law", "jt-training-needs"],
  shafira: ["jt-boolean-sourcing", "cold-email", "jt-job-design"],
  nirmala: ["jt-employee-lifecycle", "jt-labor-law"],
  saraswati: ["jt-structured-interview", "jt-cv-screening-rubric"],
  kukuh: ["jt-payroll-bpjs", "jt-pph21-ter", "jt-labor-law"],
  widuri: ["jt-labor-law", "jt-employee-lifecycle", "jt-sop-writing"],

  // Operasional & produktivitas
  hayati: ["jt-jastip-ops", "jt-cs-reply", "jt-inventory-control"],
  purnama: ["jt-inventory-control", "jt-data-dashboard"],
  dwipa: ["jt-program-reporting", "jt-data-dashboard", "writing-guidelines"],
  wicitra: ["jt-meeting-minutes", "writing-guidelines"],
  nawang: ["jt-kanban", "writing-plans"],
  kalandra: ["jt-time-blocking", "jt-meeting-minutes"],
  swasti: ["jt-time-blocking", "jt-kanban", "jt-okr-kpi"],
  inggit: ["jt-email-triage", "jt-cs-reply"],

  // Ekspor & logistik
  sutan: ["jt-export-docs", "jt-logistics-costing"],
  samudra: ["jt-b2b-icp", "cold-email", "jt-export-docs"],
  hamzah: ["jt-trade-compliance", "jt-export-docs"],
  bahari: ["jt-logistics-costing", "jt-decision-matrix"],
  rinjani: ["jt-negotiation", "cold-email", "jt-supplier-evaluation"],
  sadewa: ["jt-supplier-evaluation", "jt-decision-matrix", "jt-costing-hpp"],

  // Konstruksi & interior
  darma: ["jt-rab-ahsp", "jt-budget-variance"],
  arsa: ["ai-image-generation", "jt-interior-layout", "high-end-visual-design"],
  gunadi: ["jt-construction-schedule", "jt-rab-ahsp", "jt-risk-register", "jt-construction-contract"],
  tirta: ["jt-construction-schedule", "jt-risk-register"],
  yasmin: ["jt-client-brief", "jt-persona-research"],
  paramitha: ["jt-interior-layout", "ai-image-generation", "high-end-visual-design"],
  wastu: ["jt-tropical-architecture", "jt-interior-layout", "jt-client-brief"],
  hening: ["jt-rab-ahsp", "jt-construction-schedule"],
  arunika: ["jt-tropical-architecture", "jt-interior-layout", "ai-image-generation"],
  sora: ["content-strategy", "social-content", "jt-short-video-script"],
  kevin: ["jt-site-supervision", "jt-rab-ahsp", "jt-structural-safety"],
  zora: ["paid-ads", "content-strategy", "jt-sales-pipeline"],
  langit: ["jt-construction-schedule", "jt-risk-register", "jt-meeting-minutes"],
  hasna: ["jt-construction-contract", "jt-proposal-writing"],
  baskoro: ["jt-structural-safety", "jt-rab-ahsp"],
  tanggon: ["jt-site-supervision", "jt-structural-safety"],

  // Properti
  kalista: ["jt-property-intake", "jt-property-listing"],
  nurani: ["jt-property-listing", "writing-guidelines"],
  wiryawan: ["jt-market-sizing", "pricing-strategy", "jt-sales-pipeline"],
  dahlia: ["jt-property-photo", "ai-image-generation"],
  fathan: ["jt-property-listing", "copywriting", "social-content"],

  // Kesehatan
  mutiara: ["jt-health-ad-ethics", "copywriting"],
  syifa: ["jt-health-literacy", "writing-guidelines"],
  hakim: ["jt-clinic-ops", "jt-health-ad-ethics", "pricing-strategy"],
  ghaisan: ["jt-health-literacy", "high-end-visual-design", "ai-image-generation"],
  amalia: ["jt-patient-communication", "jt-cs-reply"],
  ghina: ["jt-clinic-ops", "jt-sop-writing", "jt-inventory-control"],
  felisa: ["brandkit", "jt-brand-positioning", "jt-health-ad-ethics"],

  // Asuransi
  mahardika: ["jt-insurance-literacy", "jt-risk-register"],
  nayla: ["jt-insurance-literacy", "writing-guidelines"],
  wangi: ["jt-insurance-literacy", "jt-ojk-marketing-ethics"],
  fatih: ["jt-ojk-marketing-ethics", "content-strategy", "social-content"],
  santoso: ["jt-ojk-marketing-ethics", "jt-sales-pipeline", "jt-okr-kpi"],
  sabrina: ["jt-insurance-needs", "jt-insurance-literacy"],
  tsania: ["jt-claims-guidance", "jt-insurance-literacy"],

  // Pelatihan
  wijaya: ["jt-training-needs", "jt-kirkpatrick", "jt-okr-kpi"],
  nalini: ["jt-instructional-design", "jt-curriculum-design"],
  adhyaksa: ["jt-instructional-design", "writing-guidelines", "jt-ebook-writing"],
  rukmini: ["jt-kirkpatrick", "jt-data-dashboard"],
  rumi: ["jt-event-rundown", "launch-strategy"],
  dyah: ["jt-slide-design", "jt-instructional-design"],
  widari: ["jt-kurikulum-merdeka", "jt-instructional-design"],
  kenanga: ["jt-coaching-framework", "jt-okr-kpi"],

  // Kuliner
  melinda: ["jt-menu-engineering", "jt-costing-hpp"],
  kemala: ["jt-franchise-model", "jt-fpa-modeling", "jt-sop-writing"],
  izzati: ["jt-perizinan-umkm", "jt-food-safety"],
  bayhaqi: ["jt-site-selection", "jt-fpa-modeling", "jt-decision-matrix"],
  atmaja: ["jt-menu-engineering", "jt-okr-kpi", "jt-site-selection"],
  ningsih: ["jt-sop-writing", "jt-food-safety"],
};

const byId = new Map(SKILLS.map((s) => [s.id, s]));

export function getSkill(id: string): Skill | undefined {
  return byId.get(id);
}

export function skillsForAgent(agentId: string): Skill[] {
  return (AGENT_SKILLS[agentId] ?? []).map((id) => byId.get(id)).filter((s): s is Skill => Boolean(s));
}

export function skillUrl(skill: Skill): string | null {
  if (skill.source === "github" && skill.repo) return `https://github.com/${skill.repo}`;
  return skill.source === "skills.sh" && skill.path ? `https://www.skills.sh/${skill.path}` : null;
}
