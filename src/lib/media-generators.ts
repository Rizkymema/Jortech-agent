/**
 * Generator media (gambar, video, suara, musik) yang dipakai agen. Semuanya dijalankan DI KOMPUTER PENGGUNA oleh klien AI
 * dengan akun/kuota milik pengguna sendiri; server Jorgtech tidak membuat media dan tidak memotong kredit.
 * Bawaan: Google Flow lewat server MCP Flow (video & gambar), narasi Flow (suara), Epidemic Sound (musik).
 */

export const MEDIA_KINDS = ["video", "gambar", "suara", "musik"] as const;
export type MediaKind = (typeof MEDIA_KINDS)[number];
export const MEDIA_KIND_LABEL: Record<MediaKind, string> = { video: "Video", gambar: "Gambar", suara: "Suara/narasi", musik: "Musik & SFX" };

export type MediaGenerator = {
  id: string;
  nama: string;
  jenis: MediaKind[];
  /** mcp = lewat tool MCP di klien; lokal = program di komputer pengguna; web = situs/aplikasi (klien menyiapkan paket prompt bila tidak bisa mengakses). */
  cara: "mcp" | "lokal" | "web";
  biaya: string;
  langkah: string[];
  catatan?: string;
};

export const GENERATORS: MediaGenerator[] = [
  {
    id: "google-flow",
    nama: "Google Flow (Veo 3.1, Omni, Nano Banana)",
    jenis: ["video", "gambar"],
    cara: "mcp",
    biaya:
      "Kredit Google AI milik pengguna. Perkiraan per klip video: Omni 1.1 Flash 7–12, Veo 3.1 Lite 10, Fast 20, Quality 100; gambar 0. Server Jorgtech: 0.",
    langkah: [
      "`flow_status` dulu: pastikan Flow terbuka & login, lihat sisa kredit dan playbook prompt.",
      "Proyek baru (opsional): `flow_new_project` dengan nama proyek Jorgtech.",
      "Tokoh/maskot/produk yang muncul berulang: buat sekali dengan `flow_character` (gratis), lalu rujuk `asset:<nama>` di `reference_images` setiap adegan.",
      "Tulis prompt per adegan dalam BAHASA INGGRIS: aksi, shot & gerak kamera, lokasi, gaya, cahaya, suara. Gerak kamera siap pakai: `flow_techniques`.",
      "`flow_generate` dengan `project`, `scenes[]` (type video/gambar, `aspect_ratio` 9:16 atau 16:9, `model`, `duration` untuk Omni, `reference_images`, `first_frame`/`chain_previous` untuk menyambung adegan) dan `max_credits` sebagai batas aman.",
      "`flow_wait` sampai selesai, lalu `flow_download` (pakai `download_quality: upscaled` untuk 1080p/2K, gratis).",
      "Narasi: `flow_narrate` (gratis). Gabungkan: `flow_assemble` (urutan klip, musik + `duck_music`, `loudness` -14 untuk media sosial, kartu penutup).",
      "Simpan ke proyek Jorgtech: `jorgtech_upload_url` → unggah MP4 → `jorgtech_save_result` dengan `catatan_qa`.",
    ],
    catatan:
      "Sebelum membuat video, tunjukkan perkiraan kredit Google per adegan dan minta persetujuan pengguna; gambar gratis. Video AI Google membawa tanda SynthID; platform tetap meminta label konten AI.",
  },
  {
    id: "flow-narrate",
    nama: "Narasi Flow MCP (Kokoro lokal / Gemini TTS)",
    jenis: ["suara"],
    cara: "mcp",
    biaya: "Gratis (Kokoro berjalan di komputer; Gemini TTS gratis dengan batas harian).",
    langkah: [
      "Tulis naskah per baris (±2,5 kata per detik: 25 kata ≈ 10 detik).",
      "`flow_narrate` satu take untuk satu narasi utuh; `engine` kokoro (bawaan, suara Inggris) atau gemini (suara Flow, bisa bahasa Indonesia), `voice` dari `flow_voices`.",
      "Letakkan di video dengan `flow_assemble` (`voiceover` atau `voice_lines`).",
    ],
  },
  {
    id: "edge-tts",
    nama: "Edge TTS (Ardi/Gadis, bahasa Indonesia)",
    jenis: ["suara"],
    cara: "lokal",
    biaya: "Gratis.",
    langkah: [
      "Pasang sekali: `pip install edge-tts`.",
      "Per baris: `edge-tts --voice id-ID-ArdiNeural --text \"...\" --write-media baris-01.mp3 --write-subtitles baris-01.vtt` (perempuan: id-ID-GadisNeural).",
      "Gabungkan dengan video lewat `flow_assemble` atau ffmpeg; subtitle .vtt bisa dipakai untuk caption per kata.",
    ],
  },
  {
    id: "elevenlabs",
    nama: "ElevenLabs",
    jenis: ["suara", "musik"],
    cara: "web",
    biaya: "Kredit/langganan ElevenLabs milik pengguna (berbayar).",
    langkah: [
      "Pakai hanya setelah pengguna setuju (berbayar).",
      "Bila klien punya tool/akses ElevenLabs: buat suara per baris dengan voice yang dipilih pengguna; bila tidak: serahkan naskah per baris + arahan suara (nada, kecepatan, jeda).",
    ],
  },
  {
    id: "epidemic-sound",
    nama: "Epidemic Sound (musik & SFX berlisensi)",
    jenis: ["musik"],
    cara: "mcp",
    biaya: "Langganan Epidemic Sound milik pengguna.",
    langkah: [
      "Cari musik per babak/mood dengan tool Epidemic Sound di klien (mis. SearchRecordings / SearchSoundEffects), unduh versi yang cocok (DownloadRecording / DownloadSoundEffect).",
      "Pasang di `flow_assemble` dengan `music`, `music_volume`, `duck_music`, dan `music_curve`.",
      "Catat judul & artis untuk kredit di deskripsi.",
    ],
  },
  {
    id: "musik-pengguna",
    nama: "Pustaka musik/SFX milik pengguna",
    jenis: ["musik"],
    cara: "lokal",
    biaya: "Gratis (file milik pengguna).",
    langkah: ["Tanyakan folder musik/SFX pengguna, pilih yang cocok dengan mood, lalu pasang lewat `flow_assemble` atau ffmpeg."],
  },
  {
    id: "higgsfield",
    nama: "Higgsfield (Seedance, Kling, dll.)",
    jenis: ["video", "gambar"],
    cara: "web",
    biaya: "Kredit Higgsfield milik pengguna.",
    langkah: [
      "Siapkan paket per adegan: frame awal (gambar dari Flow/Nano Banana), prompt gerak singkat (aksi + kamera), durasi, rasio.",
      "Bila klien bisa mengakses Higgsfield, jalankan; bila tidak, serahkan paket prompt + gambar referensi untuk diunggah pengguna.",
    ],
  },
  {
    id: "kling",
    nama: "Kling",
    jenis: ["video"],
    cara: "web",
    biaya: "Kredit Kling milik pengguna.",
    langkah: ["Image-to-video lebih stabil: siapkan frame awal + prompt gerak (aksi, kamera, durasi 5/10 dtk) + negative prompt.", "Serahkan paket bila klien tidak bisa mengakses Kling."],
  },
  {
    id: "runway",
    nama: "Runway",
    jenis: ["video"],
    cara: "web",
    biaya: "Kredit Runway milik pengguna.",
    langkah: ["Siapkan frame awal + prompt gerak dan arah kamera; durasi pendek per klip, lalu gabungkan.", "Serahkan paket bila klien tidak bisa mengakses Runway."],
  },
  {
    id: "midjourney",
    nama: "Midjourney",
    jenis: ["gambar"],
    cara: "web",
    biaya: "Langganan Midjourney milik pengguna.",
    langkah: ["Prompt bahasa Inggris + parameter (`--ar 9:16`, `--style raw`, `--sref` untuk konsistensi gaya).", "Serahkan prompt bila klien tidak bisa mengakses Midjourney."],
  },
];

export const DEFAULT_GENERATOR: Record<MediaKind, string> = {
  video: "google-flow",
  gambar: "google-flow",
  suara: "flow-narrate",
  musik: "epidemic-sound",
};

export const generatorById = (id: string) => GENERATORS.find((g) => g.id === id);

export const REFERENCE_RULE =
  "Gambar referensi (wajah, produk, logo, gaya) WAJIB dikirim sebagai input gambar ke generator (mis. `reference_images`, `first_frame`, `image`), bukan sekadar dideskripsikan di prompt.";

/** Panduan lengkap satu jenis media untuk tool jorgtech_media_kit. */
export function mediaKitText(jenis: MediaKind, pilihan?: string, preferensiProyek?: Partial<Record<MediaKind, string>>): string {
  const fromProject = preferensiProyek?.[jenis];
  const id = pilihan || fromProject || DEFAULT_GENERATOR[jenis];
  const g = generatorById(id);
  const others = GENERATORS.filter((x) => x.jenis.includes(jenis) && x.id !== id);
  if (!g || !g.jenis.includes(jenis)) {
    return `Generator "${id}" tidak mendukung ${MEDIA_KIND_LABEL[jenis].toLowerCase()}. Pilihan: ${GENERATORS.filter((x) => x.jenis.includes(jenis)).map((x) => `\`${x.id}\``).join(", ")}.`;
  }
  const asal = pilihan ? "dipilih di permintaan ini" : fromProject ? "preferensi proyek" : "bawaan Jorgtech";
  return [
    `# Generate ${MEDIA_KIND_LABEL[jenis].toLowerCase()}: ${g.nama} (\`${g.id}\`, ${asal})`,
    "Dijalankan di komputer pengguna oleh kamu (klien AI) dengan akun/kuota pengguna. Server Jorgtech tidak membuat media dan tidak memotong kredit.",
    `**Biaya:** ${g.biaya}`,
    "## Langkah",
    g.langkah.map((l, i) => `${i + 1}. ${l}`).join("\n"),
    `**Referensi:** ${REFERENCE_RULE}`,
    g.cara === "web"
      ? "**Bila tidak punya akses ke alat ini:** serahkan paket siap pakai (prompt per adegan/baris, rasio, durasi, gambar referensi) dan langkah unggahnya ke pengguna."
      : g.cara === "mcp"
        ? "**Bila tool MCP-nya tidak tersedia di klienmu:** beri tahu pengguna cara menyambungkannya, atau pakai alternatif di bawah."
        : "",
    g.catatan ? `**Catatan:** ${g.catatan}` : "",
    others.length ? `## Alternatif\n${others.map((x) => `- \`${x.id}\` — ${x.nama} (${x.biaya})`).join("\n")}` : "",
    "Ubah pilihan bawaan proyek dengan `jorgtech_project_update` (parameter `generator`).",
  ]
    .filter(Boolean)
    .join("\n\n");
}
