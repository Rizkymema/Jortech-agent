# Jorgtech — Agen AI untuk bisnis

Web platform agen AI (Next.js 16 + React 19 + Tailwind CSS 4) dengan tampilan gelap bergaya aurora oranye-biru.
Semua gambar (avatar tim, sampul studio, latar hero, kartu keunggulan) dibuat dengan Google Flow (Nano Banana).

## Menjalankan

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

### Menyambungkan AI sungguhan (Claude API)

Ambil kunci di https://console.anthropic.com (menu API keys), lalu isi **di sisi server**:

- **Lokal:** salin `.env.example` menjadi `.env.local` dan isi `ANTHROPIC_API_KEY=sk-ant-...`, lalu jalankan ulang `npm run dev`.
- **Hosting (Vercel/lainnya):** Project Settings → Environment Variables → tambahkan `ANTHROPIC_API_KEY`, lalu deploy ulang.
  Kunci tidak pernah masuk ke repo GitHub maupun ke browser (`.env*` sudah diabaikan oleh `.gitignore`).

Variabel opsional: `ANTHROPIC_MODEL` (model bawaan, default `claude-opus-5-5`) dan `AI_RATE_LIMIT_PER_MIN` (default 20 permintaan per IP per menit).

**Pilih model:** pemilih model di bilah atas dashboard (Opus 5.5, Sonnet 5.5, Haiku 5.5, Fable 5.2) berlaku untuk chat agen, Alat,
Studio Kampanye, dan Studio Sinema. Pilihan disimpan di browser. Server hanya menerima model yang ada di `src/lib/models.ts`, jadi
pengunjung tidak bisa meminta model sembarangan. Tambah atau ubah model dan harganya di file itu.

**Kredit & pemakaian:** setiap jawaban live di situs (chat, studio, alat) dihitung dalam kredit sesuai token yang dipakai
(1 kredit = Rp100, kurs tetap `USD_TO_IDR` di `models.ts`) dan dicatat di server (`src/lib/usage.ts`, Vercel Blob privat,
satu berkas per bulan). Halaman **Pemakaian** (`/app/langganan`) menampilkan total, per hari, per sumber, per model, per agen,
dan aktivitas terbaru, sama di semua perangkat. Pencatatan aktif setelah Vercel Blob dihubungkan (`BLOB_READ_WRITE_TOKEN`).
Saldo akun Anthropic-mu sendiri hanya terlihat di console.anthropic.com.

### Rekrut agen ke Claude (lewat MCP)

Agen tetap berjalan di server Jorgtech; Claude atau AI lain memanggilnya lewat MCP.

- **Pilih otomatis:** tool `jorgtech_kerjakan` menerima tugas apa saja. Bila pengguna menyebut agen ("pakai Lingga"), agen itu
  yang dipakai; bila tidak, `src/lib/agent-router.ts` memilih agen paling cocok dari kata kunci (gratis, tanpa memanggil AI).
  Router yang sama dipakai kotak tugas di dashboard.
- **Skill tim:** `GET /api/agents/skill-tim` (`?format=zip`) adalah satu skill Claude (`jorgtech-tim`) untuk semua agen.
- **Skill per agen (Rekrut):** `GET /api/agents/<id>/skill` (`?format=zip`) menghasilkan `SKILL.md` pemanggil, mis.
  `/jorgtech-lingga` di Claude Code. Skill ini tidak berisi prompt agen; ia hanya memanggil `jorgtech_ask_agent`.
- **Prompt MCP:** setiap agen juga tersedia sebagai prompt MCP (`/mcp__jorgtech__<id>` di Claude Code) tanpa memasang apa pun.

Halaman terkait: `/app/tim` (katalog Rekrut + coba router), `/app/tim/<id>` (profil: Ringkasan, Job desk, Skill),
`/chat` dan `/chat/<id>` (aplikasi khusus chat dengan daftar agen di samping).

### Server MCP (sambungkan Claude atau AI lain)

Endpoint `POST /api/mcp` adalah server MCP (Streamable HTTP, stateless) di atas SDK resmi `@modelcontextprotocol/sdk`.

1. Buat kunci acak di halaman **Integrasi** (atau `node -e "console.log('jt_live_'+require('crypto').randomBytes(24).toString('hex'))"`).
2. Pasang sebagai `MCP_API_KEY` di environment server (lokal: `.env.local`; Vercel: Environment Variables), lalu deploy ulang.
3. Sambungkan klien dengan header `Authorization: Bearer <MCP_API_KEY>`:
   - Claude Code: `claude mcp add --transport http jorgtech https://domain-kamu/api/mcp --header "Authorization: Bearer <MCP_API_KEY>"`
   - Claude Desktop (lewat `mcp-remote`) dan Cursor/lainnya: contoh konfigurasinya ada di halaman Integrasi.

Tool yang tersedia: `jorgtech_kerjakan` (pilih agen otomatis), `jorgtech_list_agents` (dengan filter `query`/`category`),
`jorgtech_ask_agent`, `jorgtech_list_tools`, `jorgtech_run_tool`, `jorgtech_campaign`, `jorgtech_storyboard`, plus 177 prompt agen.
Lewat MCP, Jorgtech **tidak menjalankan AI dan tidak memakai kredit**: tiap tool mengembalikan brief kerja (peran agen, skill,
format hasil), lalu Claude/Gemini/AI pemanggil yang mengerjakan dengan kuotanya sendiri dan membuat file/proyek nyata.
Klien yang mewajibkan OAuth (Gemini, claude.ai, ChatGPT) cukup memasukkan URL server dan menyetujui di halaman izin.
Tanpa `MCP_API_KEY` endpoint membalas 503; kunci salah membalas 401.

Tanpa kunci, chat Tim AI, Alat berbasis AI, Studio Kampanye, dan Studio Sinema tetap bisa dicoba dalam **mode demo**
(jawaban contoh). Dengan kunci, semuanya memakai Claude lewat `src/app/api/generate/route.ts`. Lencana di header chat
menunjukkan "Terhubung ke Claude" atau "Mode demo" (status dibaca dari `GET /api/status`).

Kesalahan umum dari Claude API (kunci salah, saldo habis, model tidak ditemukan, batas laju) ditampilkan sebagai pesan
galat di UI, bukan sebagai balasan agen.

> **Keamanan:** login di versi ini masih demo (disimpan di browser), jadi `/api/generate` terbuka untuk siapa pun yang
> mengetahui alamatnya. Di sana sudah ada pembatas laju per IP, tetapi sifatnya per instance. Sebelum dipublikasikan,
> pasang **batas belanja bulanan** di console.anthropic.com dan sambungkan autentikasi asli (atau penyimpanan bersama
> seperti Redis/KV untuk pembatas laju).

## Halaman

| Alamat | Isi |
|---|---|
| `/` | Landing page: hero, keunggulan, fitur, produk, langkah, keamanan, testimoni, harga, FAQ, integrasi |
| `/masuk`, `/daftar` | Masuk & daftar (versi demo, disimpan di browser) |
| `/app` | Ringkasan: kotak tugas yang memilih anggota tim otomatis, pemakaian Claude bulan ini, proyek berjalan, studio, tim, aktivitas terbaru |
| `/app/proyek`, `/app/proyek/[id]` | Proyek: ruang kerja bertab (ringkasan, papan tugas kanban, tim AI yang direkrut, artefak, layanan pelanggan WhatsApp/Telegram, anggota) |
| `/app/studio` | Semua studio (tab): Gambar, Video, Kampanye, Sinema, Papan Ide |
| `/app/tim`, `/app/tim/[id]` | 12 anggota Tim AI; chat + panel profil dengan tombol "Rekrut ke proyek" |
| `/app/alat` | Alat cepat: caption, deskripsi produk, hook iklan, ringkas, terjemah, kalkulator HPP, teks ke suara |
| `/app/berkas` | Berkas: unggah, cari, urutkan, ganti nama, hapus, folder per proyek |
| `/app/integrasi` | 22 konektor, API key, perintah CLI, panduan Claude Desktop, daftar tools MCP |
| `/app/langganan` | Pemakaian Claude dari catatan server: total kredit & biaya, per hari, per sumber, per model, per agen, aktivitas |
| `/app/akun` | Akun & keamanan: ganti username dan kata sandi admin |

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

- Login admin dan catatan pemakaian sudah di server. Pembayaran belum ada, dan proyek serta berkas masih disimpan di browser.
- Studio Gambar, Video, dan Papan Ide menampilkan pratinjau generatif. Claude API menghasilkan teks, bukan gambar/video,
  jadi sambungkan API model gambar/video terpisah untuk hasil asli.
- Tombol Hubungkan pada 22 konektor aplikasi di halaman Integrasi masih simulasi (tersimpan di browser). Server MCP-nya sendiri nyata.
- Testimoni di landing page (Rahma, Dimas, Nadia) adalah isi contoh. Ganti dengan testimoni asli sebelum dipromosikan (`src/lib/data.ts`).
