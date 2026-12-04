#!/usr/bin/env node
// Kunci semua skill eksternal: tulis skills/registry.json dan salin isi skill berlisensi permisif ke skills/<nama>/.
//
//   node scripts/vendor-skills.mjs            # kunci ke commit di registry (atau HEAD untuk skill baru)
//   node scripts/vendor-skills.mjs --only gh-hyperframes,copywriting
//
// Skill tanpa lisensi jelas TIDAK disalin (repo ini publik); hanya metadata + URL terkunci di commit SHA.
// Untuk menaikkan versi, pakai scripts/update-skills.mjs (branch terpisah + review manual).
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REGISTRY, SKILLS_DIR, buildEntry, loadDefinitions, raw } from "./skills-lib.mjs";

export async function vendor({ only = null, bump = false, today = new Date().toISOString().slice(0, 10) } = {}) {
  const defs = await loadDefinitions();
  const current = existsSync(REGISTRY) ? JSON.parse(readFileSync(REGISTRY, "utf8")) : { skills: [] };
  const byName = new Map(current.skills.map((s) => [s.nama, s]));
  const out = [];
  for (const def of defs) {
    const prev = byName.get(def.nama);
    if (only && !only.includes(def.nama)) {
      if (prev) out.push(prev);
      continue;
    }
    // Tanpa --bump: tetap di commit yang sudah dikunci.
    const pinned = !bump && prev?.commit ? prev.commit : undefined;
    let built;
    try {
      built = await buildEntry(def, pinned && prev ? prev.tanggal_review : today, pinned);
    } catch (error) {
      // Satu skill bermasalah tidak menghentikan yang lain; dicatat agar terlihat saat review.
      built = {
        entry: {
          nama: def.nama, judul: def.judul, sumber: def.repo ? `github:${def.repo}` : def.url, commit: null, lisensi: "tidak diketahui",
          boleh_komersial: "cek", tanggal_review: today, status: "tidak-ditemukan", file: [], catatan: String(error.message ?? error),
        },
        files: [],
      };
    }
    const { entry, files } = built;
    const dir = path.join(SKILLS_DIR, def.nama);
    rmSync(dir, { recursive: true, force: true });
    if (files.length) {
      for (const f of files) {
        const target = path.join(dir, f);
        mkdirSync(path.dirname(target), { recursive: true });
        writeFileSync(target, await raw(entry.sumber.replace("github:", ""), entry.commit, f));
      }
    }
    out.push(entry);
    console.log(`${entry.status.padEnd(16)} ${entry.nama.padEnd(28)} ${entry.lisensi.padEnd(12)} ${entry.commit?.slice(0, 7) ?? "-"}  ${files.length} file`);
  }
  mkdirSync(SKILLS_DIR, { recursive: true });
  const registry = {
    catatan:
      "Registry skill terkunci Jorgtech. Dibuat oleh scripts/vendor-skills.mjs. Jangan edit manual: ubah definisi di src/lib/skills.ts / motion-library.ts lalu jalankan ulang skrip.",
    dibuat: today,
    skills: out.sort((a, b) => a.nama.localeCompare(b.nama)),
  };
  writeFileSync(REGISTRY, JSON.stringify(registry, null, 2) + "\n");
  return registry;
}

if (import.meta.url === `file://${process.argv[1].replace(/\\/g, "/")}` || process.argv[1].endsWith("vendor-skills.mjs")) {
  const i = process.argv.indexOf("--only");
  const only = i > 0 ? process.argv[i + 1].split(",") : null;
  vendor({ only, bump: process.argv.includes("--bump") }).catch((e) => {
    console.error(e);
    process.exit(1);
  });
}
