/**
 * Membaca jawaban agen: rencana kerja (```rencana), kemajuan tiap langkah, artifact HTML/SVG yang bisa
 * dipratinjau, dan apakah jawaban layak dibuka sebagai dokumen (PDF/DOCX).
 *
 * Protokol (diminta di system prompt, lihat personas.ts):
 *   ```rencana
 *   - Langkah pertama
 *   - Langkah kedua
 *   ```
 *   ## Langkah pertama
 *   ...hasil...
 *   ## Langkah kedua
 *   ...hasil...
 */

export type StepStatus = "done" | "active" | "todo";
export type PlanStep = { label: string; status: StepStatus };
export type Artifact = { kind: "html" | "svg"; title: string; code: string };

const PLAN_RE = /```rencana[^\n]*\n([\s\S]*?)(?:```|$)/;

/** Langkah-langkah dari blok ```rencana (boleh belum tertutup saat streaming). */
export function parsePlan(text: string): string[] {
  const m = PLAN_RE.exec(text);
  if (!m) return [];
  return m[1]
    .split("\n")
    .map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, "").trim())
    .filter((l) => l.length > 0)
    .slice(0, 8);
}

/** Teks jawaban tanpa blok rencana (untuk ekspor dokumen). */
export function stripPlan(text: string): string {
  return text.replace(/```rencana[^\n]*\n[\s\S]*?(?:```\n?|$)/, "").trim();
}

/** Apakah blok rencana sudah selesai ditulis. */
function planClosed(text: string) {
  const start = text.indexOf("```rencana");
  return start >= 0 && text.indexOf("```", start + 3) > start;
}

/**
 * Status tiap langkah berdasarkan apa yang sudah benar-benar ditulis agen:
 * judul `## ` ke-n muncul → langkah n sedang dikerjakan, langkah sebelumnya selesai.
 * Tanpa rencana: tahap nyata dari aliran (memahami → menulis → menyiapkan hasil).
 */
export function progressSteps(text: string, finished: boolean): PlanStep[] {
  const plan = parsePlan(text);
  const body = stripPlan(text);

  if (plan.length === 0) {
    const writing = body.length > 0;
    const inCode = (body.match(/```/g)?.length ?? 0) % 2 === 1;
    return [
      { label: "Memahami tugas", status: writing || finished ? "done" : "active" },
      { label: inCode ? "Menulis kode" : "Menulis jawaban", status: finished ? "done" : writing ? "active" : "todo" },
      { label: "Menyiapkan hasil", status: finished ? "done" : "todo" },
    ];
  }

  if (finished) return plan.map((label) => ({ label, status: "done" }));
  if (!planClosed(text)) {
    return [
      { label: "Menyusun rencana", status: "active" },
      ...plan.map((label) => ({ label, status: "todo" as StepStatus })),
    ];
  }
  const headings = (body.match(/^#{2,3}\s+/gm) ?? []).length;
  const current = Math.min(Math.max(headings - 1, 0), plan.length - 1);
  return plan.map((label, i) => ({ label, status: i < current ? "done" : i === current ? "active" : "todo" }));
}

/** Halaman HTML atau gambar SVG di dalam blok kode jawaban, siap dipratinjau. */
export function extractArtifacts(text: string): Artifact[] {
  const out: Artifact[] = [];
  const re = /```([a-zA-Z0-9]*)[^\n]*\n([\s\S]*?)```/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const lang = m[1].toLowerCase();
    const code = m[2].trim();
    const isHtml = lang === "html" || lang === "htm" || /^\s*(<!doctype html|<html[\s>])/i.test(code);
    const isSvg = lang === "svg" || (/^\s*<svg[\s>]/i.test(code) && !isHtml);
    if (!isHtml && !isSvg) continue;
    if (isHtml && code.length < 80) continue; // potongan kecil, bukan halaman
    out.push({ kind: isHtml ? "html" : "svg", title: artifactTitle(code, isHtml ? "html" : "svg"), code });
  }
  return out;
}

function artifactTitle(code: string, kind: "html" | "svg") {
  const title = /<title>([^<]{1,80})<\/title>/i.exec(code)?.[1] ?? /<h1[^>]*>([^<]{1,80})<\/h1>/i.exec(code)?.[1];
  return title?.trim() || (kind === "html" ? "Halaman HTML" : "Gambar SVG");
}

/** Dokumen HTML lengkap untuk iframe pratinjau (fragmen dibungkus, SVG ditengahkan). */
export function previewDocument(art: Artifact): string {
  if (art.kind === "svg") {
    return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;height:100%;display:grid;place-items:center;background:#fff}svg{max-width:100%;max-height:100vh}</style></head><body>${art.code}</body></html>`;
  }
  if (/<html[\s>]/i.test(art.code)) return art.code;
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><script src="https://cdn.tailwindcss.com"></script></head><body>${art.code}</body></html>`;
}

/** Jawaban panjang berstruktur (judul, bagian) yang layak dibuka sebagai dokumen. */
export function isDocument(text: string): boolean {
  const body = stripPlan(text);
  const prose = body.replace(/```[\s\S]*?```/g, "");
  return prose.length >= 500 && /^#{1,3}\s+/m.test(prose);
}

/**
 * Isi dokumen yang diekspor: tanpa blok rencana, dan bila ada judul "# ...", mulai dari judul itu
 * (bagian langkah kerja sebelumnya bukan bagian dokumen).
 */
export function documentBody(text: string): string {
  const body = stripPlan(text);
  const h1 = /^#\s+\S/m.exec(body);
  return h1 ? body.slice(h1.index) : body;
}

/** Judul dokumen: judul # pertama, lalu ## pertama, atau cadangan. */
export function documentTitle(text: string, fallback = "Dokumen"): string {
  const body = stripPlan(text);
  const h = /^#\s+(.+)$/m.exec(body)?.[1] ?? /^##\s+(.+)$/m.exec(body)?.[1];
  return (h ?? fallback).replace(/[*_`#]/g, "").trim().slice(0, 80) || fallback;
}

/** Nama berkas aman dari judul. */
export function fileSlug(title: string) {
  return (
    title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "")
      .slice(0, 60) || "dokumen"
  );
}
