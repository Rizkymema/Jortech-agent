# Jorgtech — Agen AI untuk bisnis

Web platform agen AI (Next.js 16 + React 19 + Tailwind CSS 4) dengan tampilan gelap bergaya aurora oranye-biru.
Semua gambar (avatar tim, sampul studio, latar hero, kartu keunggulan) dibuat dengan Google Flow (Nano Banana).

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

### Menyambungkan AI sungguhan

Salin `.env.example` menjadi `.env.local`, lalu isi:

```
ANTHROPIC_API_KEY=sk-ant-...
```

Tanpa kunci, chat Tim AI, Alat berbasis AI, Studio Kampanye, dan Studio Sinema tetap bisa dicoba dalam **mode demo**
(jawaban contoh). Dengan kunci, semuanya memakai Claude (`claude-opus-5-5`) lewat `src/app/api/generate/route.ts`.

## Halaman

| Alamat | Isi |
|---|---|
| `/` | Landing page: hero, keunggulan, fitur, produk, langkah, keamanan, testimoni, harga, FAQ, integrasi |
| `/masuk`, `/daftar` | Masuk & daftar (versi demo, disimpan di browser) |
| `/app` | Ringkasan: kotak tugas yang memilih anggota tim otomatis, saldo kredit, proyek berjalan, studio, tim, kabar |
| `/app/proyek`, `/app/proyek/[id]` | Proyek: ruang kerja bertab (ringkasan, papan tugas kanban, tim AI yang direkrut, artefak, layanan pelanggan WhatsApp/Telegram, anggota) |
| `/app/studio` | Semua studio (tab): Gambar, Video, Kampanye, Sinema, Papan Ide |
| `/app/tim`, `/app/tim/[id]` | 12 anggota Tim AI; chat + panel profil dengan tombol "Rekrut ke proyek" |
| `/app/alat` | Alat cepat: caption, deskripsi produk, hook iklan, ringkas, terjemah, kalkulator HPP, teks ke suara |
| `/app/berkas` | Berkas: unggah, cari, urutkan, ganti nama, hapus, folder per proyek |
| `/app/integrasi` | 22 konektor, API key, perintah CLI, panduan Claude Desktop, daftar tools MCP |
| `/app/langganan` | Saldo kredit, isi ulang (nominal + voucher demo `COBA50`), paket, riwayat transaksi |

Bilah atas dashboard: pencarian cepat (Ctrl+K), notifikasi, dan pemilih workspace.
| `/app/workspace-baru` | Membuat workspace (Bisnis / Klien / Pribadi) |

## Struktur

```
src/
  app/            halaman (App Router) dan API route
  components/
    landing/      bagian-bagian landing page
    app/          shell dashboard, chat, alat, studio
    ui/           logo, aurora, avatar, markdown, reveal
  lib/
    data.ts       daftar tim, studio, kabar, alat, konektor, paket, FAQ
    personas.ts   system prompt tiap anggota tim / alat / studio
    store.ts      state lokal (localStorage) yang tersinkron
public/images/    gambar hasil Google Flow
```

Ganti nama brand di `src/lib/site.ts`.

## Logo & gerak

- Logo resmi ada di `public/logo/` (`mark.png` lambang, `wordmark.png` tulisan, `full.png` gabungan, `logo-asli.jpg`
  sumber). Favicon dan ikon aplikasi: `src/app/icon.png`, `apple-icon.png`, `favicon.ico`. Komponen: `components/ui/logo.tsx`.
- Gerak ada di blok `MOTION` pada `src/app/globals.css` dan komponen kecil di `components/ui/`: `kinetic-text` (kata muncul
  3D), `parallax` (kedalaman pointer + scroll, kemiringan mockup), `scroll-words` (kalimat menyala mengikuti scroll),
  `counter`, `tilt`, `in-view`. Ikon Lucide bereaksi otomatis saat disentuh lewat CSS.
- Semua gerak mati otomatis bila perangkat memakai pengaturan "kurangi gerakan" (`prefers-reduced-motion`).
- Ikon 3D di hero (`public/images/ikon/`) dibuat di Google Flow; pengaturan letaknya di `components/landing/hero-icons.tsx`.

## Yang masih versi demo

- Login, pembayaran, dan penyimpanan berkas belum tersambung ke server; data disimpan di browser.
- Studio Gambar, Video, dan Papan Ide menampilkan pratinjau generatif. Sambungkan API model gambar/video untuk hasil asli.
- Endpoint MCP di halaman Integrasi masih contoh.
- Testimoni (Rahma, Dimas, Nadia), angka seperti "12+ agen AI", dan proyek "Peluncuran Sambal Roa" adalah isi contoh.
  Ganti dengan data asli sebelum situs dipublikasikan (`src/lib/data.ts`, `src/lib/projects.ts`).
