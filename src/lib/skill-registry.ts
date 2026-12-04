import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { LICENSE_LABEL, REGISTRY, registryEntry, type RegistryEntry } from "./skill-meta";
import { SKILLS } from "./skills";

/**
 * Registry skill terkunci (skills/registry.json, dibuat scripts/vendor-skills.mjs).
 * - "tersalin": isi disalin ke skills/<nama>/ pada commit SHA tertentu (lisensi permisif), disajikan server.
 * - "terkunci-tautan": lisensi tidak jelas, isi TIDAK disalin; klien membaca dari URL GitHub pada commit SHA itu.
 * - "pustaka": pustaka/alat kode; hanya versi & lisensi terkunci.
 * - "sumber-web": tidak bisa dikunci ke commit; pakai ringkasan Jorgtech.
 * Skill buatan Jorgtech ("internal") disajikan dari src/lib/skills.ts.
 */

/** Cari skill dari id, id tanpa awalan gh-, atau judul. */
export function resolveSkillName(query: string): string | null {
  const q = query.trim().toLowerCase();
  const all = [...REGISTRY.map((e) => ({ id: e.nama, title: e.judul })), ...SKILLS.map((s) => ({ id: s.id, title: s.name }))];
  return (
    all.find((x) => x.id === q)?.id ??
    all.find((x) => x.id === `gh-${q}`)?.id ??
    all.find((x) => x.title.toLowerCase() === q)?.id ??
    all.find((x) => x.title.toLowerCase().includes(q) || x.id.includes(q))?.id ??
    null
  );
}

const MAX_CHARS = 60_000;
const skillsDir = () => path.join(process.cwd(), "skills");

function readVendored(nama: string, file: string): string | null {
  const full = path.join(skillsDir(), nama, file);
  // Cegah path traversal: file harus tetap di dalam skills/<nama>/.
  if (!full.startsWith(path.join(skillsDir(), nama) + path.sep) || !existsSync(full)) return null;
  return readFileSync(full, "utf8");
}

function mainFile(e: RegistryEntry): string | undefined {
  const skillMds = e.file.filter((f) => /(^|\/)SKILL\.md$/.test(f)).sort((a, b) => a.length - b.length);
  return skillMds[0] ?? e.file.find((f) => /README\.md$/i.test(f)) ?? e.file[0];
}

function clip(text: string): string {
  return text.length > MAX_CHARS ? `${text.slice(0, MAX_CHARS)}\n\n…(dipotong; minta bagian yang lebih spesifik dengan parameter \`bagian\`)` : text;
}

/** Ambil satu bagian: path file (persis atau akhiran), atau judul heading di file utama. */
function findPart(e: RegistryEntry, bagian: string): { label: string; text: string } | null {
  const b = bagian.trim().replace(/^\/+/, "");
  const file = e.file.find((f) => f === b) ?? e.file.find((f) => f.endsWith(`/${b}`) || f.endsWith(b));
  if (file) {
    const text = readVendored(e.nama, file);
    if (text !== null) return { label: file, text };
  }
  const main = mainFile(e);
  const body = main ? readVendored(e.nama, main) : null;
  if (body) {
    const lines = body.split("\n");
    const i = lines.findIndex((l) => /^#{1,4}\s/.test(l) && l.toLowerCase().includes(b.toLowerCase()));
    if (i >= 0) {
      const level = /^#+/.exec(lines[i])![0].length;
      const end = lines.findIndex((l, j) => j > i && new RegExp(`^#{1,${level}}\\s`).test(l));
      return { label: `${main} › ${lines[i].replace(/^#+\s*/, "")}`, text: lines.slice(i, end < 0 ? undefined : end).join("\n") };
    }
  }
  return null;
}

/** Teks respons jorgtech_get_skill. */
export function getSkillText(query: string, bagian?: string): { ok: boolean; text: string } {
  const nama = resolveSkillName(query);
  if (!nama) {
    const sample = REGISTRY.slice(0, 12).map((e) => e.nama).join(", ");
    return { ok: false, text: `Skill "${query}" tidak ditemukan. Contoh nama: ${sample}. Nama skill ada di job desk agen.` };
  }
  const e = registryEntry(nama);
  if (!e) {
    // Skill buatan Jorgtech.
    const s = SKILLS.find((x) => x.id === nama)!;
    return { ok: true, text: `# Skill: ${s.name} (\`${s.id}\`)\nsumber: Jorgtech (internal) · lisensi: milik Jorgtech · boleh_komersial: ya\n\n${s.summary}\n\n${s.guide}` };
  }

  const meta =
    `# Skill: ${e.judul} (\`${e.nama}\`)\n` +
    `sumber: ${e.sumber} · commit: ${e.commit ?? "-"} · lisensi: ${e.lisensi} · boleh_komersial: ${e.boleh_komersial} · ditinjau: ${e.tanggal_review} · status: ${e.status}` +
    (e.boleh_komersial !== "ya" ? `\n⚠️ ${LICENSE_LABEL}` : "") +
    (e.catatan ? `\nCatatan: ${e.catatan}` : "");
  const parts = e.file.length ? `\n\n## Bagian tersedia\n${e.file.map((f) => `- ${f}`).join("\n")}` : "";

  switch (e.status) {
    case "tersalin": {
      if (bagian) {
        const part = findPart(e, bagian);
        if (!part) return { ok: false, text: `${meta}\n\nBagian "${bagian}" tidak ditemukan.${parts}` };
        return { ok: true, text: `${meta}\n\n## Isi: ${part.label}\n\n${clip(part.text)}` };
      }
      const main = mainFile(e);
      const body = main ? readVendored(e.nama, main) : null;
      return { ok: Boolean(body), text: `${meta}${parts}\n\n## Isi: ${main}\n\n${clip(body ?? "(file tidak tersedia di server)")}` };
    }
    case "terkunci-tautan":
      return {
        ok: true,
        text:
          `${meta}\n\nIsi skill ini TIDAK disalin ke server Jorgtech karena lisensinya tidak jelas. ` +
          `Baca langsung dari GitHub pada commit terkunci berikut (bukan versi terbaru):\n` +
          e.file.map((f) => `- ${e.url_terkunci}${f}`).join("\n"),
      };
    case "pustaka":
      return {
        ok: true,
        text:
          `${meta}\n\nPustaka kode. Versi terkunci: ${e.paket ? `${e.paket.npm ? `npm ${e.paket.npm}` : `pip ${e.paket.pip}`}@${e.paket.versi}` : `commit ${e.commit}`}. ` +
          `Pasang versi itu (mis. \`${e.paket?.npm ? `npm i ${e.paket.npm}@${e.paket.versi}` : e.paket?.pip ? `pip install ${e.paket.pip}==${e.paket.versi}` : "lihat repo"}\`).`,
      };
    default: {
      const s = SKILLS.find((x) => x.id === e.nama);
      return { ok: true, text: `${meta}\n\nSumber tidak bisa dikunci ke commit. Pakai ringkasan Jorgtech:\n\n${s?.guide ?? ""}` };
    }
  }
}
