import { DEFAULT_GENERATOR, MEDIA_KINDS, MEDIA_KIND_LABEL, generatorById } from "./media-generators";
import { getAgent } from "./data";
import { COLOR_ROLES, COLOR_ROLE_LABEL, TASK_STATUSES, TASK_STATUS_LABEL, type Project } from "./projects";

/**
 * Blok "Data proyek" yang disisipkan ke setiap brief MCP bila proyek disebut. Murni (tanpa I/O).
 * Tujuannya: agen memakai fakta & brand nyata, bukan placeholder.
 */

export const PLACEHOLDER_RULE =
  "Pakai data proyek di atas apa adanya (nama, warna, nada, fakta). Jangan menulis placeholder untuk fakta yang sudah ada. " +
  "Bila fakta yang dibutuhkan TIDAK ada, tulis placeholder huruf besar [NAMA_FAKTA] (mis. [TANGGAL_WEBINAR]) dan sebutkan daftar " +
  "placeholder di laporan akhir agar pemilik bisa melengkapinya lewat jorgtech_project_update.";

export function projectBlock(p: Project): string {
  const warna = COLOR_ROLES.filter((r) => p.brand?.warna?.[r]).map((r) => `${COLOR_ROLE_LABEL[r]} ${p.brand!.warna![r]}`);
  const aset = p.brand?.aset ?? [];
  const fakta = Object.entries(p.fakta ?? {});
  const lines = [
    `## Data proyek: ${p.name} (\`${p.id}\`)`,
    p.description ? `Deskripsi: ${p.description}` : "Deskripsi: (belum diisi)",
    `Nada bahasa: ${p.brand?.nada || "(belum diisi: pakai nada santai tapi rapi)"}`,
    `Warna brand: ${warna.length ? warna.join(", ") : "(belum diisi)"}`,
    aset.length
      ? `Aset brand: ${aset.map((a) => `${a.tipe} "${a.nama}" (\`${a.id}\`)`).join(", ")}. Ambil sebagai data: URI dengan jorgtech_project_asset (wajib untuk HTML/video yang dirender: tanpa request jaringan).`
      : "Aset brand: (belum ada font/logo; pakai font sistem dan logo teks)",
    `Generator media: ${MEDIA_KINDS.map((k) => `${MEDIA_KIND_LABEL[k]} → ${generatorById(p.generator?.[k] ?? DEFAULT_GENERATOR[k])?.nama ?? p.generator?.[k]}`).join("; ")} (panduan: jorgtech_media_kit).`,
    `Tim favorit: ${p.hired?.length ? p.hired.map((id) => { const a = getAgent(id); return a ? `${a.name} (${a.role}, \`${a.id}\`)` : id; }).join(", ") + " — utamakan mereka; agen lain tetap boleh dipakai" : "(belum dipilih; semua agen bisa dipakai)"}`,
    `Papan tugas: ${(p.tasks ?? []).length ? TASK_STATUSES.map((s) => `${TASK_STATUS_LABEL[s]} ${(p.tasks ?? []).filter((t) => t.status === s).length}`).join(", ") + " (detail: jorgtech_task_list)" : "(kosong)"}`,
    "",
    "### Fakta",
    fakta.length ? fakta.map(([k, v]) => `- ${k}: ${v}`).join("\n") : "- (belum ada fakta)",
    "",
    `**Aturan:** ${PLACEHOLDER_RULE}`,
  ];
  return lines.join("\n");
}

export const NO_PROJECT_NOTE =
  "## Data proyek\nTidak ada proyek dipilih. Bila tugas ini untuk proyek tertentu, cek jorgtech_project_list lalu panggil lagi dengan " +
  "parameter `proyek` agar brand dan fakta ikut. " +
  PLACEHOLDER_RULE;
