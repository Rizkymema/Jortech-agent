#!/usr/bin/env node
// Periksa versi baru skill terkunci dan siapkan pembaruannya untuk REVIEW MANUAL. Tidak pernah push atau deploy.
//
//   node scripts/update-skills.mjs              # laporan saja (dry-run): skill mana yang punya commit baru
//   node scripts/update-skills.mjs --apply      # buat branch skills-update-YYYYMMDD, tarik versi baru, commit di branch itu,
//                                               # tulis skills/UPDATE-REPORT.md, lalu tampilkan diff ringkas
//   ... --only copywriting,gh-hyperframes       # batasi ke skill tertentu
//
// Setelah review: gabungkan branch itu secara manual (mis. lewat pull request). Lisensi diperiksa ulang tiap pembaruan.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { REGISTRY, ROOT, SKILLS_DIR, repoInfo } from "./skills-lib.mjs";
import { vendor } from "./vendor-skills.mjs";

const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

const apply = process.argv.includes("--apply");
const i = process.argv.indexOf("--only");
const only = i > 0 ? process.argv[i + 1].split(",") : null;
const today = new Date().toISOString().slice(0, 10);

const registry = JSON.parse(readFileSync(REGISTRY, "utf8"));
const candidates = registry.skills.filter((s) => s.commit && s.sumber.startsWith("github:") && (!only || only.includes(s.nama)));

// Satu repo bisa dipakai banyak skill: cek HEAD per repo sekali saja.
const heads = new Map();
const changes = [];
for (const s of candidates) {
  const repo = s.sumber.replace("github:", "");
  if (!heads.has(repo)) heads.set(repo, repoInfo(repo));
  const head = heads.get(repo);
  if (head.sha !== s.commit) {
    changes.push({ nama: s.nama, repo, dari: s.commit.slice(0, 7), ke: head.sha.slice(0, 7), lisensi_lama: s.lisensi, lisensi_baru: head.license, catatan: s.catatan ?? "" });
  }
}

console.log(`${candidates.length} skill diperiksa, ${changes.length} punya commit baru.`);
for (const c of changes) {
  const lic = c.lisensi_lama !== c.lisensi_baru ? `  ⚠️ lisensi berubah: ${c.lisensi_lama} → ${c.lisensi_baru}` : "";
  console.log(`- ${c.nama.padEnd(30)} ${c.repo} ${c.dari} → ${c.ke}${lic}${c.catatan ? "  (dikunci di riwayat lama)" : ""}`);
}

if (!apply || !changes.length) {
  if (changes.length) console.log("\nDry-run. Jalankan dengan --apply untuk menyiapkan branch pembaruan.");
  process.exit(0);
}

// --apply: wajib working tree bersih agar branch hanya berisi pembaruan skill.
if (git("status", "--porcelain")) {
  console.error("Working tree tidak bersih. Commit atau stash dulu perubahan lain, lalu ulangi.");
  process.exit(1);
}
const base = git("rev-parse", "--abbrev-ref", "HEAD");
const branch = `skills-update-${today.replace(/-/g, "")}`;
git("switch", "-c", branch);

await vendor({ only: changes.map((c) => c.nama), bump: true, today });

const report = [
  `# Pembaruan skill ${today}`,
  "",
  `Branch: \`${branch}\` (dari \`${base}\`). Review isi setiap skill dan lisensinya sebelum digabung. Jangan deploy otomatis.`,
  "",
  "| Skill | Repo | Commit | Lisensi |",
  "|---|---|---|---|",
  ...changes.map((c) => `| ${c.nama} | ${c.repo} | ${c.dari} → ${c.ke} | ${c.lisensi_lama === c.lisensi_baru ? c.lisensi_baru : `${c.lisensi_lama} → **${c.lisensi_baru}**`} |`),
  "",
].join("\n");
writeFileSync(path.join(SKILLS_DIR, "UPDATE-REPORT.md"), report);

git("add", "skills");
git("commit", "-m", `skills: pembaruan ${changes.length} skill terkunci (${today}) untuk review`);
console.log(`\nBranch ${branch} siap direview. Ringkasan diff:\n`);
console.log(git("diff", "--stat", `${base}...${branch}`));
console.log(`\nKembali ke branch semula: git switch ${base}`);
