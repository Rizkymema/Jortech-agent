/**
 * Katalog tool MCP: satu-satunya sumber nama dan ringkasan tool. Server MCP mendaftarkan tool hanya dari katalog ini
 * (dan menolak start bila tidak cocok), dan brief/job desk membangkitkan daftar alat dari sini, jadi brief tidak pernah
 * menyebut tool yang tidak terdaftar.
 */
export type McpToolInfo = {
  name: string;
  group: "agen" | "tim" | "alat" | "skill" | "render" | "proyek" | "info";
  /** Ringkasan satu baris untuk brief dan jorgtech_server_info. */
  summary: string;
  /** Mengembalikan brief kerja (klien AI yang mengerjakan). */
  brief?: boolean;
};

export const MCP_TOOLS: McpToolInfo[] = [
  { name: "jorgtech_server_info", group: "info", summary: "Versi server & brief, daftar tool, dan changelog." },
  { name: "jorgtech_list_agents", group: "agen", summary: "Katalog agen hidup (cari dengan query/category); satu-satunya sumber nama dan id agen." },
  { name: "jorgtech_kerjakan", group: "agen", summary: "Pilih agen otomatis dari kata kunci tugas (atau agen yang disebut) dan ambil brief kerjanya.", brief: true },
  { name: "jorgtech_ask_agent", group: "agen", summary: "Ambil brief kerja satu agen tertentu.", brief: true },
  { name: "jorgtech_team_plan", group: "tim", summary: "Rencana tim dari Direktur: langkah berurutan (agen, input, output, perkiraan biaya) + brief tiap langkah; opsional langsung jadi tugas di papan proyek. Gratis." },
  { name: "jorgtech_task_create", group: "tim", summary: "Tambah tugas ke papan proyek (antre)." },
  { name: "jorgtech_task_list", group: "tim", summary: "Papan tugas proyek: antre, proses, selesai, gagal (dengan agen, catatan, dan hasil terkait)." },
  { name: "jorgtech_task_move", group: "tim", summary: "Pindahkan tugas (antre → proses → selesai/gagal) dengan catatan; save_result + tugas_id otomatis menyelesaikannya." },
  { name: "jorgtech_get_skill", group: "skill", summary: "Isi skill versi terkunci (commit SHA) beserta lisensinya; parameter `bagian` untuk file/heading tertentu." },
  { name: "jorgtech_media_kit", group: "render", summary: "Panduan generate video/gambar/suara/musik dengan alat pengguna (bawaan Google Flow lewat MCP Flow); 0 kredit Jorgtech." },
  { name: "jorgtech_render_kit", group: "render", summary: "Kontrak render HTML→MP4, skrip render.mjs, dan template 9:16; render dilakukan di komputer pengguna (0 kredit)." },
  { name: "jorgtech_list_tools", group: "alat", summary: "Daftar alat cepat beserta kolom isiannya." },
  { name: "jorgtech_run_tool", group: "alat", summary: "Instruksi satu alat cepat (caption, deskripsi produk, hook iklan, dll.).", brief: true },
  { name: "jorgtech_campaign", group: "alat", summary: "Brief Studio Kampanye untuk rencana kampanye.", brief: true },
  { name: "jorgtech_storyboard", group: "alat", summary: "Brief Studio Sinema untuk storyboard 6 shot.", brief: true },
  { name: "jorgtech_project_list", group: "proyek", summary: "Daftar proyek di dashboard Jorgtech dan hasil di dalamnya." },
  { name: "jorgtech_project_create", group: "proyek", summary: "Buat proyek (folder hasil) baru." },
  { name: "jorgtech_project_detail", group: "proyek", summary: "Data proyek lengkap: deskripsi, warna brand per peran, nada bahasa, aset, dan fakta." },
  { name: "jorgtech_project_update", group: "proyek", summary: "Ubah data proyek: deskripsi, warna brand, nada, fakta key-value, dan unggah font/logo." },
  { name: "jorgtech_project_asset", group: "proyek", summary: "Ambil font/logo proyek sebagai data: URI (+ @font-face) untuk disematkan di HTML/video." },
  { name: "jorgtech_save_result", group: "proyek", summary: "Simpan hasil final ke folder proyek (konten langsung, atau upload_id untuk file besar) + catatan QA." },
  { name: "jorgtech_upload_url", group: "proyek", summary: "URL upload bertanda tangan (PUT, 1 jam) untuk file besar: MP4/PNG/PDF/HTML, maks 200 MB." },
  { name: "jorgtech_result_list", group: "proyek", summary: "Daftar hasil satu proyek (filter tipe), lengkap dengan agen, jalur, QA, dan status publikasi." },
  { name: "jorgtech_result_get", group: "proyek", summary: "Ambil satu hasil: teks kecil langsung, file besar lewat URL unduh bertanda tangan." },
  { name: "jorgtech_page_publish", group: "proyek", summary: "Publikasikan hasil HTML ke URL publik /p/<slug> (wajib konfirmasi pengguna)." },
  { name: "jorgtech_page_unpublish", group: "proyek", summary: "Cabut publikasi halaman HTML." },
];

export const MCP_TOOL_NAMES = MCP_TOOLS.map((t) => t.name);

/** Kalimat baku untuk deskripsi tool yang mengembalikan brief. */
export const BRIEF_NOTE =
  "Tool ini mengembalikan brief kerja; kamu (klien AI) yang mengerjakan dengan kuotamu sendiri. Tidak memotong kredit Jorgtech.";

/** Daftar tool untuk brief/job desk, dibangkitkan dari katalog. */
export function toolListMarkdown(): string {
  return MCP_TOOLS.map((t) => `- \`${t.name}\` — ${t.summary}`).join("\n");
}
