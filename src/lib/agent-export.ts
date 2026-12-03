import type { Agent } from "./data";

/**
 * "Rekrut" agen = memasang skill pemanggil di Claude (atau AI lain). Skill ini TIDAK berisi otak agen:
 * ia hanya menyuruh Claude memanggil tool MCP `jorgtech_ask_agent`, jadi agen tetap berjalan di server Jorgtech
 * (kunci Claude, model, dan kredit milik server; prompt agen tidak ikut tersebar).
 * Format mengikuti Agent Skills: folder <nama>/SKILL.md dengan frontmatter `name` dan `description`.
 */

/** Nama skill: huruf kecil, angka, tanda hubung (maks 64 karakter). */
export function skillName(agent: Agent): string {
  return `jorgtech-${agent.id}`.toLowerCase().replace(/[^a-z0-9-]/g, "-").slice(0, 64);
}

/** Nama prompt MCP untuk agen ini (muncul di Claude Code sebagai /mcp__jorgtech__<id>). */
export function mcpPromptCommand(agent: Agent): string {
  return `/mcp__jorgtech__${agent.id}`;
}

/** Kecilkan huruf pertama, kecuali singkatan (HTML, SEO, HPP) yang huruf keduanya juga kapital. */
const lowerFirst = (text: string) => (/^[A-Z][A-Z]/.test(text) ? text : text.charAt(0).toLowerCase() + text.slice(1));

/** Deskripsi frontmatter: apa yang dikerjakan dan kapan dipakai (maks 1024 karakter). */
function skillDescription(agent: Agent): string {
  const text =
    `${agent.name}, ${agent.role} dari tim AI Jorgtech (dijalankan lewat server MCP jorgtech). ${agent.description} ` +
    `Pakai saat pengguna memanggil ${agent.name}, atau meminta bantuan seputar ${agent.skills.map(lowerFirst).join(", ")}; ` +
    `misalnya: "${agent.starters[0]}".`;
  return text.length > 1024 ? `${text.slice(0, 1021)}...` : text;
}

/** Escape nilai YAML satu baris dengan tanda kutip ganda. */
const yaml = (value: string) => `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;

export const TEAM_SKILL_NAME = "jorgtech-tim";

/**
 * Satu skill untuk seluruh tim: Claude memakainya otomatis untuk tugas bisnis/kreatif dan meneruskannya ke
 * jorgtech_kerjakan, yang memilih agen paling cocok (atau agen yang disebut pengguna).
 */
export function buildTeamSkillMd(origin: string, agentCount: number, categories: string[]): string {
  const description =
    `Tim ${agentCount} agen AI Jorgtech lewat server MCP jorgtech. Pakai untuk tugas bisnis dan kreatif: landing page, website, aplikasi, ` +
    "iklan Meta/TikTok/Google, copywriting, caption, konten media sosial, naskah dan storyboard video, desain, branding, ebook dan kursus, " +
    "riset pasar, strategi penjualan, proposal, keuangan, HPP, pajak, payroll, SDM dan rekrutmen, SOP, properti, klinik, asuransi, " +
    "pelatihan, menu restoran, konstruksi, ekspor. Juga saat pengguna berkata 'pakai agen <nama>' atau menyebut nama agen Jorgtech.";
  return `---
name: ${TEAM_SKILL_NAME}
description: ${yaml(description.length > 1024 ? `${description.slice(0, 1021)}...` : description)}
---

# Tim AI Jorgtech

Jorgtech punya ${agentCount} agen spesialis (${categories.join(", ")}). Mereka berjalan di server Jorgtech dan dipanggil lewat server MCP \`jorgtech\`.

## Cara bekerja

1. Ambil tugas pengguna dan lengkapi dengan konteks penting dari percakapan (produk, target, angka, batasan).
2. Panggil tool \`jorgtech_kerjakan\` dengan:
   - \`tugas\`: tugas lengkap tadi
   - \`agent\`: isi hanya bila pengguna menyebut agen (mis. "pakai Lingga" → \`"Lingga"\`). Bila tidak disebut, kosongkan: server memilih agen paling cocok sesuai kata kunci tugas.
   - \`model\` (opsional): hanya bila pengguna meminta model tertentu.
3. Sampaikan hasilnya apa adanya, termasuk baris "Dikerjakan oleh …" dan baris biaya (model dan kredit). Boleh merapikan format, jangan mengubah isi.
   Bila hasil berisi satu file HTML lengkap (blok html), tampilkan sebagai artifact/pratinjau atau simpan sebagai file .html bila bisa. Bila berupa dokumen (diawali # judul), tawarkan menyimpannya sebagai file .md/.docx/.pdf.
4. Tugas besar berisi beberapa bagian (mis. landing page + iklan + caption): pecah dan panggil \`jorgtech_kerjakan\` untuk tiap bagian supaya tiap bagian ditangani spesialisnya.
5. Untuk mencari agen tertentu, pakai \`jorgtech_list_agents\` dengan \`query\` atau \`category\`.

## Jika server MCP jorgtech belum tersambung

Beri tahu pengguna untuk menyambungkannya dulu di ${origin}/app/integrasi (endpoint ${origin}/api/mcp, header \`Authorization: Bearer <MCP_API_KEY>\`).

## Contoh

- "Buatkan landing page kelas online" → dipilih otomatis (Pembuat Landing Page)
- "Pakai Fadli, susun struktur iklan Meta budget 200rb/hari" → Fadli
- "Hitung PPh 21 karyawan gaji 8 juta" → dipilih otomatis (Spesialis PPh 21)
`;
}

/** SKILL.md pemanggil untuk Claude. `origin` = alamat situs Jorgtech (untuk menautkan server MCP). */
export function buildSkillMd(agent: Agent, origin: string): string {
  return `---
name: ${skillName(agent)}
description: ${yaml(skillDescription(agent))}
---

# ${agent.name} — ${agent.role}

${agent.name} adalah agen AI di Jorgtech. Agen ini berjalan di server Jorgtech dan dipanggil lewat server MCP \`jorgtech\`.

## Cara bekerja

1. Ambil tugas dari permintaan pengguna. Lengkapi dengan konteks penting dari percakapan (produk, target, angka, batasan) agar ${agent.name} bisa langsung bekerja.
2. Panggil tool \`jorgtech_ask_agent\` dari server MCP \`jorgtech\` dengan:
   - \`agent\`: \`"${agent.id}"\`
   - \`message\`: tugas lengkap tadi
   - \`model\` (opsional): hanya bila pengguna meminta model tertentu; lihat \`jorgtech_models\`.
3. Sampaikan hasil dari ${agent.name} kepada pengguna apa adanya, termasuk baris biaya (model dan kredit) di akhir. Boleh merapikan format, jangan mengubah isi.
   Bila hasil berisi satu file HTML lengkap (blok html), tampilkan sebagai artifact/pratinjau atau simpan sebagai file .html bila bisa. Bila berupa dokumen (diawali # judul), tawarkan menyimpannya sebagai file .md/.docx/.pdf.
4. Untuk revisi, panggil lagi \`jorgtech_ask_agent\` dengan hasil sebelumnya dan permintaan perubahannya di \`message\`.

## Jika server MCP jorgtech belum tersambung

Jangan mengerjakan tugas ini sendiri. Beri tahu pengguna bahwa ${agent.name} perlu server MCP Jorgtech, lalu arahkan ke ${origin}/app/integrasi untuk menyambungkannya (endpoint: ${origin}/api/mcp, header \`Authorization: Bearer <MCP_API_KEY>\`).

## Contoh permintaan

${agent.starters.map((s) => `- ${s}`).join("\n")}
`;
}
