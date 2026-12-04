/**
 * Versi server MCP dan versi brief. Naikkan SERVER_VERSION bila daftar/perilaku tool berubah,
 * dan BRIEF_VERSION bila isi brief/job desk berubah. Tambahkan catatan di CHANGELOG (terbaru di atas).
 */
export const SERVER_VERSION = "2.8.0";
export const BRIEF_VERSION = "2026-12-04.8";

export const CHANGELOG: { version: string; date: string; changes: string[] }[] = [
  {
    version: "2.8.0",
    date: "2026-12-04",
    changes: [
      "18 pustaka UI/UX terkunci versi untuk agen web & antarmuka (Naswa, Lingga, Pradipta, Arka, Byakta, Irawan, Dirga): shadcn/ui, Radix, Headless UI, Ariakit, Floating UI, Sonner, cmdk, dnd kit, Recharts, Motion, React Three Fiber, Storybook, Tailwind CSS, Lucide, Satori, OKLCH Picker, axe-core, Playwright.",
      "Deteksi lisensi pustaka lebih akurat (LICENSE di akar repo, ISC, dan lisensi paket npm); MPL-2.0 aman untuk pustaka yang hanya dipakai sebagai dependency. tldraw sengaja tidak dimasukkan (lisensi produksi berbayar).",
    ],
  },
  {
    version: "2.7.1",
    date: "2026-12-04",
    changes: [
      "Galat penyimpanan kini menyebut penyebab aslinya (token tidak ada/ditolak, store tidak ditemukan, store bukan Private, layanan tidak terjangkau) + cara memperbaikinya.",
      "jorgtech_server_info melaporkan status penyimpanan proyek dan jumlah tool; instruksi server menyebut semua tool dan cara memperbarui daftar tool di klien.",
    ],
  },
  {
    version: "2.7.0",
    date: "2026-12-04",
    changes: [
      "Orkestrasi tim: tugas ke Direktur (ask_agent/kerjakan) kini mengembalikan RENCANA: langkah berurutan (agen, input, output, perkiraan biaya) + brief tiap langkah.",
      "Tool baru jorgtech_team_plan (opsi buat_tugas), jorgtech_task_create, jorgtech_task_list, jorgtech_task_move; papan tugas antre → proses → selesai/gagal.",
      "jorgtech_save_result menerima tugas_id: tugas otomatis selesai dan tertaut ke hasilnya.",
      "Tim favorit per proyek (jorgtech_project_update tim_favorit, dashboard): diutamakan di rencana & list_agents, semua agen tetap bisa dipanggil.",
    ],
  },
  {
    version: "2.6.0",
    date: "2026-12-04",
    changes: [
      "Generate media dengan alat milik pengguna: bawaan Google Flow lewat MCP Flow (video & gambar), narasi Flow, Epidemic Sound; alternatif Higgsfield, Kling, Runway, Midjourney, ElevenLabs, Edge TTS.",
      "Tool baru jorgtech_media_kit; generator pilihan per proyek lewat jorgtech_project_update (parameter generator) dan dashboard.",
      "Agen video & visual mendapat bagian 'Generate media' di job desk; referensi gambar wajib dikirim sebagai input gambar.",
      "Generate berbayar di server Jorgtech ditunda (keputusan pemilik: media dibuat di komputer pengguna).",
    ],
  },
  {
    version: "2.5.0",
    date: "2026-12-04",
    changes: [
      "Penyimpanan & publikasi: jorgtech_upload_url (URL PUT bertanda tangan, file besar sampai 200 MB), jorgtech_result_list, jorgtech_result_get.",
      "jorgtech_save_result menerima proyek_id/judul/tipe/konten/url (upload_id)/catatan_qa (nama lama tetap didukung).",
      "jorgtech_page_publish / jorgtech_page_unpublish: halaman HTML ke URL publik /p/<slug> dalam sandbox.",
      "Kuota penyimpanan total (STORAGE_QUOTA_MB, bawaan 2 GB).",
    ],
  },
  {
    version: "2.4.0",
    date: "2026-12-04",
    changes: [
      "Konteks proyek & brand: warna per peran, nada bahasa, aset (font/logo), dan fakta key-value.",
      "Tool baru: jorgtech_project_detail, jorgtech_project_update, jorgtech_project_asset (data: URI untuk render).",
      "Tool brief menerima parameter `proyek`: blok 'Data proyek' otomatis masuk ke brief beserta aturan placeholder [NAMA_FAKTA].",
    ],
  },
  {
    version: "2.3.0",
    date: "2026-12-04",
    changes: [
      "Kontrak render HTML→MP4 (renderFrame(t), ready, VIDEO, tanpa jaringan, ?render) masuk ke brief semua agen video.",
      "Tool baru jorgtech_render_kit: kontrak, skrip render.mjs (Playwright + ffmpeg, blokir jaringan, cek determinisme, contact sheet), template 9:16.",
      "Render video dilakukan di komputer pengguna; server Jorgtech tidak merender (keputusan pemilik), jalur MCP tetap 0 kredit.",
    ],
  },
  {
    version: "2.2.0",
    date: "2026-12-04",
    changes: [
      "Registry skill terkunci: setiap skill eksternal dikunci ke commit SHA (skills/registry.json) dengan sumber, lisensi, boleh_komersial, dan tanggal review.",
      "Tool baru jorgtech_get_skill: isi skill versi terkunci (+ bagian/file referensi).",
      "Brief merujuk jorgtech_get_skill, bukan URL GitHub; skill berlisensi tidak jelas diberi label 'cek lisensi'.",
      "Skill yang sudah dihapus/diganti nama di repo aslinya dikunci di commit terakhir yang masih memuatnya.",
    ],
  },
  {
    version: "2.1.0",
    date: "2026-12-04",
    changes: [
      "Pemisahan jalur: jalur MCP tidak pernah memanggil model AI di server (pengaman keras), biaya Jorgtech 0.",
      "Setiap respons MCP diawali header mesin-baca: channel, biaya_jorgtech, versi_server, versi_brief, agen_id, tool_tersedia.",
      "Tool baru jorgtech_server_info (versi, daftar tool, changelog).",
      "Daftar tool di brief dibangkitkan dari registry, bukan teks statis.",
      "Jalur aplikasi: jawaban yang terpotong dilanjutkan otomatis; hasil kosong/gagal direfund dan tercatat di ledger.",
    ],
  },
  {
    version: "2.0.0",
    date: "2026-12-03",
    changes: [
      "Semua tool agen mengembalikan brief kerja (klien AI yang mengerjakan).",
      "Tool proyek: jorgtech_project_list, jorgtech_project_create, jorgtech_save_result.",
      "jorgtech_models dihapus (biaya model hanya berlaku di jalur aplikasi).",
    ],
  },
];
