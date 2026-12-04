// Pustaka bersama untuk scripts/vendor-skills.mjs dan scripts/update-skills.mjs.
// Mengunci setiap skill eksternal ke commit SHA tertentu dan menyalin isinya HANYA bila lisensinya permisif.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import path from "node:path";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SKILLS_DIR = path.join(ROOT, "skills");
export const REGISTRY = path.join(SKILLS_DIR, "registry.json");

/** Lisensi yang boleh disalin ke repo publik (dengan menyertakan LICENSE/NOTICE). */
const PERMISSIVE = new Set(["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD", "Unlicense", "CC0-1.0"]);
const MAX_FILE = 256 * 1024;
const MAX_TOTAL = 1024 * 1024;

export function gh(apiPath) {
  const out = execFileSync("gh", ["api", apiPath], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "ignore"] });
  return JSON.parse(out);
}

export async function raw(repo, sha, file) {
  const res = await fetch(`https://raw.githubusercontent.com/${repo}/${sha}/${file.split("/").map(encodeURIComponent).join("/")}`);
  if (!res.ok) throw new Error(`${repo}@${sha.slice(0, 7)}:${file} -> ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** Pola sederhana: `*` = satu segmen, `**` = nol atau lebih segmen. */
export function globToRegex(glob) {
  const re = glob
    .split("/")
    .map((seg) => (seg === "**" ? "(?:.+/)?" : seg.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*") + "/"))
    .join("")
    .replace(/\/$/, "")
    .replace(/\(\?:\.\+\/\)\?\//g, "(?:.+/)?");
  return new RegExp(`^${re}$`);
}

/** Muat definisi skill dari kode aplikasi (sumber kebenaran: src/lib/skills.ts + motion-library.ts). */
export async function loadDefinitions() {
  const require = createRequire(path.join(ROOT, "package.json"));
  const { createJiti } = require("jiti");
  const jiti = createJiti(path.join(ROOT, "src/lib/x.ts"), { alias: { "@/": path.join(ROOT, "src") + "/" } });
  const { SKILLS } = await jiti.import(path.join(ROOT, "src/lib/skills.ts"));
  const { MOTION_REPOS } = await jiti.import(path.join(ROOT, "src/lib/motion-library.ts"));
  const { UI_LIBS } = await jiti.import(path.join(ROOT, "src/lib/ui-library.ts"));
  const defs = [];
  for (const s of SKILLS) {
    if (s.source === "skills.sh" && s.path) {
      const [owner, repo, ...rest] = s.path.split("/");
      if (owner === "site") defs.push({ nama: s.id, judul: s.name, kind: "web", url: `https://www.skills.sh/${s.path}` });
      else defs.push({ nama: s.id, judul: s.name, kind: "skill", repo: `${owner}/${repo}`, skill: rest.join("/") });
    }
  }
  for (const r of MOTION_REPOS) {
    defs.push({
      nama: `gh-${r.id}`,
      judul: r.name,
      kind: r.files?.length ? "pack" : "library",
      repo: r.repo,
      files: r.files ?? [],
      pkg: r.pkg ?? null,
    });
  }
  for (const l of UI_LIBS) {
    defs.push({ nama: `gh-${l.id}`, judul: l.name, kind: "library", repo: l.repo, files: [], pkg: l.pkg ?? null });
  }
  return defs;
}

export function repoInfo(repo) {
  const info = gh(`repos/${repo}`);
  const branch = info.default_branch;
  const sha = gh(`repos/${repo}/commits/${branch}`).sha;
  return { fullName: info.full_name, branch, sha, license: info.license?.spdx_id ?? "NONE" };
}

export function treeAt(repo, sha) {
  return gh(`repos/${repo}/git/trees/${sha}?recursive=1`).tree.filter((t) => t.type === "blob");
}

/** Deteksi lisensi dari teks LICENSE di dalam folder skill (repo tanpa lisensi tingkat atas). */
function detectLicense(text) {
  if (/Apache License[\s\S]{0,40}Version 2\.0/i.test(text)) return "Apache-2.0";
  if (/ISC License|Permission to use, copy, modify, and\/or distribute this software for any\s+purpose with or without fee/i.test(text)) return "ISC";
  if (/Permission is hereby granted, free of charge/i.test(text)) return "MIT";
  return null;
}

export function commercialOf(license, repo, kind) {
  if (repo === "remotion-dev/remotion") return "cek";
  // MPL-2.0 (copyleft per file) aman untuk pustaka yang hanya dipakai sebagai dependency tanpa diubah/disalin.
  if (kind === "library" && license === "MPL-2.0") return "ya";
  return PERMISSIVE.has(license) ? "ya" : "cek";
}

/** Lokasi lama yang namanya tidak bisa ditebak dari nama skill (diperiksa manual). */
const HISTORIC_PATHS = {
  "high-end-visual-design": "skills/soft-skill/SKILL.md",
};

/** Cari commit terakhir yang masih memuat SKILL.md untuk nama skill ini (lewat riwayat path kandidat). */
function findHistoric(def) {
  const leaf = def.skill.split("/").pop();
  const candidates = [...(HISTORIC_PATHS[def.nama] ? [HISTORIC_PATHS[def.nama]] : []), `skills/${leaf}/SKILL.md`, `${leaf}/SKILL.md`, `skills/engineering/${leaf}/SKILL.md`, `.claude/skills/${leaf}/SKILL.md`, `skills/design/${leaf}/SKILL.md`];
  for (const p of candidates) {
    let commits;
    try {
      commits = gh(`repos/${def.repo}/commits?path=${encodeURIComponent(p)}&per_page=1`);
    } catch {
      continue;
    }
    if (!commits.length) continue;
    const c = commits[0];
    const existsAt = (ref) => {
      try {
        gh(`repos/${def.repo}/contents/${p}?ref=${ref}`);
        return true;
      } catch {
        return false;
      }
    };
    if (existsAt(c.sha)) return { sha: c.sha, path: p };
    const parent = c.parents?.[0]?.sha;
    if (parent && existsAt(parent)) return { sha: parent, path: p };
  }
  return null;
}

async function versionOf(pkg) {
  try {
    if (pkg?.npm) {
      const res = await fetch(`https://registry.npmjs.org/${pkg.npm.replace("/", "%2F")}/latest`);
      if (res.ok) {
        const d = await res.json();
        return { npm: pkg.npm, versi: d.version, ...(typeof d.license === "string" ? { lisensi_paket: d.license } : {}) };
      }
    }
    if (pkg?.pip) {
      const res = await fetch(`https://pypi.org/pypi/${pkg.pip}/json`);
      if (res.ok) return { pip: pkg.pip, versi: (await res.json()).info.version };
    }
  } catch {
    // versi paket opsional
  }
  return null;
}

/**
 * Cari SKILL.md untuk nama skill dari skills.sh. Repo kadang mengganti nama folder (mis. social-content → social),
 * jadi urutannya: folder sama persis → `name:` di frontmatter → kemiripan token nama folder (bila tunggal).
 */
async function findSkillMd(def, tree, sha) {
  const leaf = def.skill.split("/").pop().toLowerCase();
  const skills = tree.filter((t) => /(^|\/)SKILL\.md$/.test(t.path) && !/(^|\/)(tests?|fixtures?)\//.test(t.path));
  const dirName = (t) => (t.path.split("/").slice(-2, -1)[0] ?? "").toLowerCase();
  const override = HISTORIC_PATHS[def.nama] && tree.find((t) => t.path === HISTORIC_PATHS[def.nama]);
  if (override) return override;
  const exact = skills.find((t) => dirName(t) === leaf);
  if (exact) return exact;
  const tokens = leaf.split(/[-_]/);
  const scored = skills
    .map((t) => ({ t, score: dirName(t).split(/[-_]/).filter((x) => tokens.includes(x)).length }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || dirName(a.t).length - dirName(b.t).length);
  for (const { t } of scored.slice(0, 6)) {
    const head = (await raw(def.repo, sha, t.path)).toString("utf8").slice(0, 600);
    if (new RegExp(`^name:\\s*["']?${leaf}["']?\\s*$`, "mi").test(head)) return t;
  }
  if (scored.length && (scored.length === 1 || scored[0].score > scored[1].score)) return scored[0].t;
  return null;
}

/**
 * Bangun satu entri registry + daftar file untuk disalin, pada commit `sha` (default: HEAD branch utama).
 * Tidak menulis apa pun ke disk.
 */
export async function buildEntry(def, today, pinned) {
  if (def.kind === "web") {
    return {
      entry: {
        nama: def.nama, judul: def.judul, sumber: def.url, commit: null, lisensi: "tidak diketahui", boleh_komersial: "cek",
        tanggal_review: today, status: "sumber-web", file: [], catatan: "Sumber berupa situs, bukan repo Git: tidak bisa dikunci ke commit. Pakai ringkasan Jorgtech.",
      },
      files: [],
    };
  }
  const info = repoInfo(def.repo);
  let sha = pinned ?? info.sha;
  let tree = treeAt(def.repo, sha);
  let wanted = [];
  let historic = null;
  if (def.kind === "skill") {
    let skillMd = await findSkillMd(def, tree, sha);
    if (!skillMd && !pinned) {
      // Skill sudah dihapus/diganti nama di versi terbaru: kunci di commit terakhir yang masih memuatnya.
      historic = findHistoric(def);
      if (historic) {
        sha = historic.sha;
        tree = treeAt(def.repo, sha);
        skillMd = tree.find((t) => t.path === historic.path) ?? null;
      }
    }
    if (!skillMd) throw new Error(`SKILL.md untuk ${def.skill} tidak ditemukan di ${def.repo}@${sha.slice(0, 7)} maupun riwayatnya`);
    const dir = skillMd.path.replace(/SKILL\.md$/, "");
    wanted = tree.filter((t) => t.path.startsWith(dir) && /\.(md|txt)$/i.test(t.path) && !/^LICENSE/i.test(t.path.slice(dir.length)));
    if (!dir) wanted = [skillMd];
  } else if (def.kind === "pack") {
    const res = def.files.map(globToRegex);
    wanted = tree.filter((t) => res.some((r) => r.test(t.path)));
  }
  wanted = wanted.filter((t) => t.size <= MAX_FILE);
  let total = 0;
  wanted = wanted.filter((t) => (total += t.size) <= MAX_TOTAL);

  let license = info.license;
  if (license === "NONE" || license === "NOASSERTION") {
    const dir = wanted[0]?.path.replace(/[^/]*$/, "") ?? "";
    // Pustaka (tanpa file disalin) boleh membaca LICENSE di akar repo.
    const lic = tree.find((t) => /^LICENSE(\.(txt|md))?$/i.test(t.path.slice(dir.length)) && t.path.startsWith(dir) && (dir || def.kind === "library"));
    if (lic) license = detectLicense((await raw(def.repo, sha, lic.path)).toString("utf8")) ?? license;
  }
  const copy = def.kind !== "library" && PERMISSIVE.has(license);
  // Ikutkan LICENSE/NOTICE dari akar repo dan dari folder skill yang disalin (wajib untuk MIT/Apache).
  const dirs = new Set(["", ...wanted.map((t) => t.path.replace(/[^/]*$/, ""))]);
  const legal = copy
    ? tree.filter((t) => /(^|\/)(LICENSE|LICENCE|NOTICE)(\.(txt|md))?$/i.test(t.path) && dirs.has(t.path.replace(/[^/]*$/, ""))).map((t) => t.path)
    : [];
  const pkgInfo = def.kind === "library" ? await versionOf(def.pkg) : null;
  // Repo tanpa LICENSE di akar (mis. monorepo): pakai lisensi yang dideklarasikan paket npm-nya.
  if ((license === "NONE" || license === "NOASSERTION") && pkgInfo?.lisensi_paket) license = pkgInfo.lisensi_paket;
  const pkg = pkgInfo ? { ...(pkgInfo.npm ? { npm: pkgInfo.npm } : { pip: pkgInfo.pip }), versi: pkgInfo.versi } : null;

  return {
    entry: {
      nama: def.nama,
      judul: def.judul,
      sumber: `github:${info.fullName}`,
      commit: sha,
      lisensi: license,
      boleh_komersial: commercialOf(license, def.repo, def.kind),
      tanggal_review: today,
      status: def.kind === "library" ? "pustaka" : copy ? "tersalin" : "terkunci-tautan",
      file: wanted.map((t) => t.path),
      ...(legal.length ? { file_lisensi: legal } : {}),
      ...(historic
        ? { catatan: `Tidak ada lagi di versi terbaru repo (dihapus atau diganti nama); dikunci di commit terakhir yang masih memuat ${historic.path}.` }
        : {}),
      ...(pkg ? { paket: pkg } : {}),
      ...(copy || def.kind === "library" ? {} : { url_terkunci: `https://raw.githubusercontent.com/${info.fullName}/${sha}/` }),
    },
    files: copy ? [...wanted.map((t) => t.path), ...legal] : [],
  };
}
