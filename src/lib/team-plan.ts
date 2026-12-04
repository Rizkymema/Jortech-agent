import { routeAgent, findAgent } from "./agent-router";
import { agents, getAgent, type Agent, type AgentCategory } from "./data";
import { PLAYBOOKS } from "./jobdesk-playbooks";
import { isDirector, isImageAgent, isVideoAgent, ledCategories } from "./jobdesk";
import { DEFAULT_GENERATOR, generatorById } from "./media-generators";
import type { Project } from "./projects";
import { skillsForAgent } from "./skills";

/**
 * Rencana tim dari seorang Direktur: langkah berurutan (agen, input, output, perkiraan biaya) + brief tiap langkah.
 * Murni deterministik (tanpa AI, tanpa I/O): server MCP tidak berpikir, AI pemanggil yang menjalankan rencananya.
 */

const PM_ID = "damar";

type Stage = { id: string; label: string; re: RegExp; output: string; verb: string };

/** Urutan tampil = urutan kerja. */
const STAGES: Stage[] = [
  { id: "riset", label: "Riset & arah", re: /riset|analis|strateg|audit|peneliti|perencana|planner/i, output: "Ringkasan riset & arah: temuan utama, sasaran, sudut pesan (docs/riset-<slug>.md)", verb: "Riset dan tetapkan arah" },
  { id: "konsep", label: "Konsep & naskah", re: /naskah|penulis|copywriter|copy|storyboard|konsep|kreatif|ide\b/i, output: "Konsep + naskah/storyboard final per baris atau adegan", verb: "Susun konsep dan naskah" },
  { id: "visual", label: "Visual", re: /desain|visual|gambar|karakter|foto|ilustr|seniman|pose/i, output: "Aset visual (gambar, kerangka, karakter) sesuai brand", verb: "Buat aset visual" },
  { id: "produksi", label: "Produksi", re: /video|motion|produser|pembuat|sutradara|animasi|klon|developer|pengembang|engineer|builder|spesialis/i, output: "Hasil utama (HTML/MP4/dokumen/kode) siap dicek", verb: "Produksi hasil utama" },
  { id: "finishing", label: "Finishing & QA", re: /editor|finishing|penguji|kualitas|\bqa\b|proofread|reviewer/i, output: "Versi final + catatan QA (kriteria lolos dicentang)", verb: "Finishing dan cek kualitas" },
  { id: "distribusi", label: "Distribusi", re: /youtube|unggah|publikasi|distribusi|\bseo\b|media buyer|\bads\b/i, output: "Paket publikasi: judul, deskripsi, jadwal, target/anggaran", verb: "Siapkan publikasi" },
];
/** Urutan pencocokan peran ke tahap (yang lebih spesifik dulu). */
const DETECT = ["finishing", "distribusi", "riset", "konsep", "visual", "produksi"];

export function stageOf(a: Agent): Stage {
  for (const id of DETECT) {
    const st = STAGES.find((s) => s.id === id)!;
    if (st.re.test(a.role)) return st;
  }
  return STAGES.find((s) => s.id === "produksi")!;
}

const STOP = new Set(
  "buat buatkan bikin bikinin tolong yang untuk dengan dari atau dalam agar saya kami kita mau ingin bisa jadi pakai sebuah satu dan ini itu juga lebih sangat bulan depan minggu hari detik menit ada saja tentang semua apapun hal".split(" "),
);
export const tokens = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 4 && !STOP.has(t));

function overlap(task: string[], text: string): number {
  const words = tokens(text);
  let n = 0;
  for (const t of task) {
    if (words.some((w) => w === t || (t.length >= 5 && w.length >= 5 && w.slice(0, 5) === t.slice(0, 5)))) n++;
  }
  return n;
}

/** Skor kecocokan agen dengan tugas: 0 bila tidak relevan (peran tidak cocok dan deskripsi hanya cocok satu kata). */
function scoreAgent(a: Agent, task: string[]): number {
  const role = overlap(task, a.role);
  const desc = overlap(task, `${a.description} ${a.skills.join(" ")}`);
  return role === 0 && desc < 2 ? 0 : role * 3 + desc;
}

/** Skor sebuah kategori untuk tugas: misi + contoh pemicu + agen paling cocok di dalamnya. */
export function categoryScore(cat: AgentCategory, words: string[]): number {
  const pb = PLAYBOOKS[cat];
  const text = `${cat} ${pb.misi} ${pb.pemicu.join(" ")}`;
  const bestAgent = Math.max(0, ...agents.filter((a) => a.category === cat).map((a) => scoreAgent(a, words)));
  const own = overlap(words, text);
  // Cocok hanya dengan nama peran (mis. kata umum "admin") tanpa cocok dengan misi tim: bobot setengah.
  return own > 0 ? own * 4 + bestAgent : bestAgent / 2;
}

/**
 * Pilih direktur + kategori tim: direktur yang diminta, atau kategori yang paling cocok dengan tugas.
 * Kategori tanpa direktur (mis. Desain, Riset) dikoordinasikan Damar dengan tim kategori itu.
 */
export function pickDirector(task: string, ref?: string): { director: Agent; reason: string; cats: AgentCategory[] } {
  const asked = ref ? findAgent(ref) : undefined;
  if (asked && asked.id !== PM_ID && isDirector(asked)) {
    return { director: asked, reason: "diminta", cats: Array.from(new Set([asked.category, ...ledCategories(asked)])) };
  }
  const route = routeAgent(task);
  const words = tokens(task);
  let bestCat: AgentCategory | undefined;
  let bestScore = 0;
  for (const c of Object.keys(PLAYBOOKS) as AgentCategory[]) {
    if (c === "Manajemen") continue;
    const base = categoryScore(c, words);
    // Router kata kunci hanya penentu bila skor seimbang.
    const sc = base > 0 ? base + (c === route.agent.category ? 0.5 : 0) : 0;
    if (sc > bestScore) {
      bestScore = sc;
      bestCat = c;
    }
  }
  const pm = getAgent(PM_ID)!;
  if (!bestCat) return { director: pm, reason: "tidak ada tim yang jelas cocok; dikoordinasikan Damar", cats: [route.agent.category] };
  const dirId = PLAYBOOKS[bestCat].direktur;
  const dir = dirId ? getAgent(dirId) : undefined;
  if (!dir) return { director: pm, reason: `tugas paling cocok dengan tim ${bestCat} (tanpa direktur; dikoordinasikan Damar)`, cats: [bestCat] };
  return { director: dir, reason: `tugas paling cocok dengan tim ${bestCat}`, cats: Array.from(new Set([dir.category, ...ledCategories(dir)])) };
}

export type PlanStep = { no: number; agent: Agent; stage: Stage; input: string; output: string; biaya: string; brief: string; message: string };
export type TeamPlan = { id: string; director: Agent; reason: string; task: string; steps: PlanStep[] };

function costFor(a: Agent, stage: Stage, project?: Project): string {
  if (isVideoAgent(a) && (stage.id === "produksi" || stage.id === "visual")) {
    const g = generatorById(project?.generator?.video ?? DEFAULT_GENERATOR.video);
    return `Render HTML di laptop: 0. Bila membuat klip AI (${g?.nama ?? "generator video"}): ${g?.biaya ?? "biaya alat pengguna"} Minta persetujuan dulu.`;
  }
  if (isImageAgent(a) && stage.id !== "riset") {
    const g = generatorById(project?.generator?.gambar ?? DEFAULT_GENERATOR.gambar);
    return `Gambar lewat ${g?.nama ?? "generator gambar"}: ${g?.biaya ?? "biaya alat pengguna"}`;
  }
  return "0 (brief MCP gratis; dikerjakan dengan kuota AI kamu)";
}

/** Susun rencana tim. Agen dipilih per tahap dari tim direktur; tim favorit proyek diutamakan. */
export function buildTeamPlan(task: string, opts: { director?: string; project?: Project; maxSteps?: number } = {}): TeamPlan {
  const { director, reason, cats } = pickDirector(task, opts.director);
  const favorites = new Set(opts.project?.hired ?? []);
  const team = agents.filter((a) => cats.includes(a.category) && a.id !== director.id && a.id !== PM_ID && !isDirector(a));
  const words = tokens(task);

  /** Agen terbaik satu tahap. Tahap dipakai bila ada agen yang cocok dengan tugas; di dalamnya tim favorit menang. */
  const best = (stage: Stage, requireMatch: boolean) => {
    const scored = team.filter((a) => stageOf(a).id === stage.id).map((a) => ({ a, s: scoreAgent(a, words) }));
    if (!scored.length || (requireMatch && !scored.some((x) => x.s > 0))) return undefined;
    const favs = scored.filter((x) => favorites.has(x.a.id));
    const pool = favs.length ? favs : requireMatch ? scored.filter((x) => x.s > 0) : scored;
    return pool.reduce((top, x) => (x.s > top.s ? x : top)).a;
  };

  const chosen = new Map<string, Agent>();
  for (const st of STAGES) {
    const a = best(st, true);
    if (a) chosen.set(st.id, a);
  }
  // Minimal konsep + produksi bila tugas terlalu umum untuk dicocokkan.
  for (const id of ["konsep", "produksi"]) {
    if (chosen.size >= 2) break;
    if (!chosen.has(id)) {
      const a = best(STAGES.find((s) => s.id === id)!, false);
      if (a) chosen.set(id, a);
    }
  }
  if (!chosen.size && team.length) chosen.set(stageOf(team[0]).id, team[0]);

  const maxSteps = opts.maxSteps ?? 6;
  const ordered = STAGES.filter((s) => chosen.has(s.id)).slice(0, maxSteps);
  const proyek = opts.project ? `, proyek: "${opts.project.name}"` : "";
  const steps: PlanStep[] = ordered.map((stage, i) => {
    const a = chosen.get(stage.id)!;
    const prev = i === 0 ? undefined : ordered[i - 1];
    const input = prev ? `Tugas utama + hasil langkah ${i} (${prev.label})` : "Tugas utama + data proyek (brand, fakta)";
    const pb = PLAYBOOKS[a.category];
    const skills = skillsForAgent(a.id).slice(0, 4).map((s) => `\`${s.id}\``);
    const message = `Langkah ${i + 1} dari rencana ${director.name}: ${stage.verb.toLowerCase()} untuk tugas "${task.slice(0, 400)}". Input: ${input}. Serahkan: ${stage.output}.`;
    const brief = [
      `- **Tugas langkah:** ${stage.verb} untuk tugas utama, sesuai peran ${a.role}.`,
      `- **Input:** ${input}`,
      `- **Output:** ${stage.output}`,
      `- **Kriteria lolos:** ${(pb?.kriteria ?? []).slice(0, 2).join("; ") || "sesuai brief"}`,
      skills.length ? `- **Skill:** ${skills.join(", ")} (ambil dengan jorgtech_get_skill)` : "",
      `- **Brief lengkap:** \`jorgtech_ask_agent\` { agent: "${a.id}"${proyek ? `, proyek: "${opts.project!.name}"` : ""}, message: "${message.replace(/"/g, "'")}" }`,
    ]
      .filter(Boolean)
      .join("\n");
    return { no: i + 1, agent: a, stage, input, output: stage.output, biaya: costFor(a, stage, opts.project), brief, message };
  });
  const id = `plan_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { id, director, reason, task, steps };
}

const cell = (s: string) => s.replace(/\|/g, "/").replace(/\n/g, " ");

/** Rencana dalam markdown untuk AI pemanggil. */
export function teamPlanText(plan: TeamPlan, opts: { project?: Project; taskIds?: string[] } = {}): string {
  const { director, steps } = plan;
  const fav = opts.project?.hired?.length ? ` Tim favorit proyek diutamakan (${opts.project.hired.map((id) => getAgent(id)?.name ?? id).join(", ")}).` : "";
  const ids = opts.taskIds;
  if (!steps.length) {
    return [
      `# Rencana tim: ${director.name} (${director.role})`,
      `Tugas "${plan.task.slice(0, 600)}" terlalu umum untuk dipecah jadi langkah tim.`,
      "Tanyakan ke pengguna hasil akhir yang diinginkan (mis. video iklan 30 detik, strategi peluncuran, laporan keuangan), atau panggil lagi dengan `direktur` tertentu. Daftar direktur & tim: `jorgtech_list_agents`.",
    ].join("\n\n");
  }
  return [
    `# Rencana tim: ${director.name} (${director.role})`,
    `Rencana \`${plan.id}\` untuk tugas: "${plan.task.slice(0, 600)}". Direktur dipilih karena ${plan.reason}.${fav} Rencana ini gratis di jalur MCP (biaya Jorgtech 0).`,
    [
      "| No | Agen | Input | Output | Perkiraan biaya |",
      "|---|---|---|---|---|",
      ...steps.map((s) => `| ${s.no} | ${s.agent.name} (${cell(s.agent.role)}, \`${s.agent.id}\`) | ${cell(s.input)} | ${cell(s.output)} | ${cell(s.biaya)} |`),
      `| ${steps.length + 1} | ${director.name} (review) | Semua hasil langkah | Hasil final tersimpan + laporan | 0 |`,
    ].join("\n"),
    "## Brief tiap langkah",
    ...steps.map((s) => `### Langkah ${s.no} — ${s.stage.label}: ${s.agent.name}${ids?.[s.no - 1] ? ` (tugas \`${ids[s.no - 1]}\`)` : ""}\n${s.brief}\n- **Perkiraan biaya:** ${s.biaya}`),
    `### Langkah ${steps.length + 1} — Review direktur: ${director.name}\n- Cek setiap hasil terhadap kriteria lolos; gagal → perbaiki dengan catatan spesifik (maks. 3 kali per langkah).\n- Simpan hasil final dengan \`jorgtech_save_result\` lalu laporkan ke pengguna.`,
    "## Cara menjalankan",
    [
      "1. Tunjukkan tabel rencana ke pengguna dan minta persetujuan (terutama langkah yang memakai kredit alat pengguna). Pengguna boleh mengganti agen: semua 177 agen tetap bisa dipanggil langsung.",
      ids?.length
        ? "2. Tugas sudah dibuat di papan proyek (id di atas)."
        : "2. Bila ada proyek: buat tugas di papan dengan `jorgtech_team_plan` (`buat_tugas: true`) atau `jorgtech_task_create`.",
      "3. Per langkah: `jorgtech_task_move` ke `proses` → ambil brief lengkap dengan `jorgtech_ask_agent` → kerjakan → simpan dengan `jorgtech_save_result` + `tugas_id` (tugas otomatis `selesai`). Gagal → `jorgtech_task_move` ke `gagal` dengan `catatan`.",
      "4. Hasil langkah sebelumnya menjadi input langkah berikutnya. Pantau progres dengan `jorgtech_task_list`.",
    ].join("\n"),
  ].join("\n\n");
}
