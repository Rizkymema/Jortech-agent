"use client";

import { parseBlocks, type Block } from "@/components/ui/markdown";
import { documentBody, documentTitle, fileSlug } from "./artifacts";

/**
 * Ekspor jawaban agen (markdown) menjadi berkas: PDF (lewat dialog cetak browser), Word .docx, Markdown, dan CSV.
 * Semuanya berjalan di browser; tidak ada data yang dikirim ke server.
 */

export function downloadBlob(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadText(filename: string, text: string, type = "text/plain;charset=utf-8") {
  downloadBlob(filename, new Blob([text], { type }));
}

/* ---------- inline: **tebal**, *miring*, `kode`, [tautan](url) ---------- */

type Run = { text: string; bold?: boolean; italic?: boolean; code?: boolean };

function inlineRuns(text: string): Run[] {
  const runs: Run[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(_[^_\s][^_]*_)|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) runs.push({ text: text.slice(last, m.index) });
    const t = m[0];
    if (t.startsWith("`")) runs.push({ text: t.slice(1, -1), code: true });
    else if (t.startsWith("**")) runs.push({ text: t.slice(2, -2), bold: true });
    else if (t.startsWith("[")) runs.push({ text: /^\[([^\]]+)\]/.exec(t)?.[1] ?? t });
    else runs.push({ text: t.slice(1, -1), italic: true });
    last = m.index + t.length;
  }
  if (last < text.length) runs.push({ text: text.slice(last) });
  return runs;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function inlineHtml(text: string) {
  return inlineRuns(text)
    .map((r) => {
      const t = esc(r.text);
      if (r.code) return `<code>${t}</code>`;
      if (r.bold) return `<strong>${t}</strong>`;
      if (r.italic) return `<em>${t}</em>`;
      return t;
    })
    .join("");
}

function blocksToHtml(blocks: Block[]) {
  return blocks
    .map((b) => {
      switch (b.type) {
        case "h": {
          const tag = b.level <= 1 ? "h1" : b.level === 2 ? "h2" : "h3";
          return `<${tag}>${inlineHtml(b.text)}</${tag}>`;
        }
        case "p":
          return `<p>${b.text.split("\n").map(inlineHtml).join("<br>")}</p>`;
        case "ul":
          return `<ul>${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("")}</ul>`;
        case "ol":
          return `<ol>${b.items.map((i) => `<li>${inlineHtml(i)}</li>`).join("")}</ol>`;
        case "code":
          return `<pre><code>${esc(b.text)}</code></pre>`;
        case "quote":
          return `<blockquote>${inlineHtml(b.text)}</blockquote>`;
        case "hr":
          return "<hr>";
        case "table":
          return `<table><thead><tr>${b.head.map((h) => `<th>${inlineHtml(h)}</th>`).join("")}</tr></thead><tbody>${b.rows
            .map((r) => `<tr>${r.map((c) => `<td>${inlineHtml(c)}</td>`).join("")}</tr>`)
            .join("")}</tbody></table>`;
      }
    })
    .join("\n");
}

const PRINT_CSS = `
  @page { size: A4; margin: 18mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: "Inter", "Segoe UI", Arial, sans-serif; color: #111827; font-size: 11.5pt; line-height: 1.6; margin: 0; }
  h1 { font-size: 20pt; margin: 0 0 10pt; line-height: 1.25; }
  h2 { font-size: 14.5pt; margin: 16pt 0 6pt; }
  h3 { font-size: 12.5pt; margin: 12pt 0 4pt; }
  p, ul, ol, table, pre, blockquote { margin: 0 0 8pt; }
  ul, ol { padding-left: 18pt; }
  code { font-family: Consolas, Menlo, monospace; font-size: 9.5pt; background: #f3f4f6; padding: 1px 4px; border-radius: 3px; }
  pre { background: #f3f4f6; padding: 8pt 10pt; border-radius: 6px; white-space: pre-wrap; word-break: break-word; }
  pre code { background: none; padding: 0; }
  table { width: 100%; border-collapse: collapse; font-size: 10pt; }
  th, td { border: 1px solid #d1d5db; padding: 5pt 7pt; text-align: left; vertical-align: top; }
  th { background: #f3f4f6; }
  blockquote { border-left: 3px solid #ff8a1f; padding-left: 10pt; color: #374151; }
  hr { border: 0; border-top: 1px solid #e5e7eb; margin: 12pt 0; }
  .meta { color: #6b7280; font-size: 9pt; margin-bottom: 14pt; }
`;

/** HTML dokumen lengkap bergaya cetak (dipakai pratinjau dan PDF). */
export function documentHtml(markdown: string, title?: string) {
  const body = documentBody(markdown);
  const name = title ?? documentTitle(markdown);
  return `<!doctype html><html lang="id"><head><meta charset="utf-8"><title>${esc(name)}</title><style>${PRINT_CSS}</style></head><body>${blocksToHtml(parseBlocks(body))}</body></html>`;
}

/** PDF: buka dialog cetak browser untuk dokumen ini (pilih "Simpan sebagai PDF"). */
export function printDocument(markdown: string, title?: string) {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  Object.assign(frame.style, { position: "fixed", right: "0", bottom: "0", width: "0", height: "0", border: "0" });
  document.body.appendChild(frame);
  const doc = frame.contentDocument;
  if (!doc) return;
  doc.open();
  doc.write(documentHtml(markdown, title));
  doc.close();
  window.setTimeout(() => {
    frame.contentWindow?.focus();
    frame.contentWindow?.print();
    window.setTimeout(() => frame.remove(), 60_000);
  }, 250);
}

/** Word .docx sungguhan (judul, paragraf, daftar, tabel, kode, kutipan). */
export async function exportDocx(markdown: string, title?: string) {
  const d = await import("docx");
  const name = title ?? documentTitle(markdown);
  const blocks = parseBlocks(documentBody(markdown));

  const runs = (text: string, extra: { bold?: boolean; italics?: boolean } = {}) =>
    inlineRuns(text).map(
      (r) =>
        new d.TextRun({
          text: r.text,
          bold: r.bold || extra.bold,
          italics: r.italic || extra.italics,
          ...(r.code ? { font: "Consolas", shading: { type: d.ShadingType.CLEAR, fill: "F3F4F6", color: "auto" } } : {}),
        }),
    );

  const children: (InstanceType<typeof d.Paragraph> | InstanceType<typeof d.Table>)[] = [];
  for (const b of blocks) {
    switch (b.type) {
      case "h":
        children.push(
          new d.Paragraph({
            heading: b.level <= 1 ? d.HeadingLevel.HEADING_1 : b.level === 2 ? d.HeadingLevel.HEADING_2 : d.HeadingLevel.HEADING_3,
            children: runs(b.text),
          }),
        );
        break;
      case "p":
        for (const line of b.text.split("\n")) children.push(new d.Paragraph({ children: runs(line), spacing: { after: 120 } }));
        break;
      case "ul":
        for (const item of b.items) children.push(new d.Paragraph({ children: runs(item), bullet: { level: 0 } }));
        break;
      case "ol":
        b.items.forEach((item, i) =>
          children.push(new d.Paragraph({ children: [new d.TextRun(`${i + 1}. `), ...runs(item)], indent: { left: 360 } })),
        );
        break;
      case "code":
        for (const line of b.text.split("\n"))
          children.push(
            new d.Paragraph({
              children: [new d.TextRun({ text: line || " ", font: "Consolas", size: 18 })],
              shading: { type: d.ShadingType.CLEAR, fill: "F3F4F6", color: "auto" },
            }),
          );
        break;
      case "quote":
        children.push(new d.Paragraph({ children: runs(b.text, { italics: true }), indent: { left: 400 } }));
        break;
      case "hr":
        children.push(new d.Paragraph({ text: "" }));
        break;
      case "table": {
        const cell = (text: string, header = false) =>
          new d.TableCell({
            children: [new d.Paragraph({ children: runs(text, { bold: header }) })],
            ...(header ? { shading: { type: d.ShadingType.CLEAR, fill: "F3F4F6", color: "auto" } } : {}),
          });
        children.push(
          new d.Table({
            width: { size: 100, type: d.WidthType.PERCENTAGE },
            rows: [
              new d.TableRow({ tableHeader: true, children: b.head.map((h) => cell(h, true)) }),
              ...b.rows.map((r) => new d.TableRow({ children: b.head.map((_, j) => cell(r[j] ?? "")) })),
            ],
          }),
        );
        children.push(new d.Paragraph({ text: "" }));
        break;
      }
    }
  }

  const docx = new d.Document({
    creator: "Jorgtech",
    title: name,
    styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
    sections: [{ children }],
  });
  downloadBlob(`${fileSlug(name)}.docx`, await d.Packer.toBlob(docx));
}

/** Semua tabel di jawaban sebagai CSV (dibuka di Excel/Google Sheets). Mengembalikan false bila tidak ada tabel. */
export function exportCsv(markdown: string, title?: string): boolean {
  const tables = parseBlocks(documentBody(markdown)).filter((b): b is Extract<Block, { type: "table" }> => b.type === "table");
  if (!tables.length) return false;
  const cell = (v: string) => `"${v.replace(/\*\*|`/g, "").replace(/"/g, '""')}"`;
  const csv = tables.map((t) => [t.head, ...t.rows].map((r) => r.map(cell).join(",")).join("\r\n")).join("\r\n\r\n");
  // BOM agar Excel membaca UTF-8 dengan benar
  downloadText(`${fileSlug(title ?? documentTitle(markdown))}.csv`, `﻿${csv}`, "text/csv;charset=utf-8");
  return true;
}

export function exportMarkdown(markdown: string, title?: string) {
  downloadText(`${fileSlug(title ?? documentTitle(markdown))}.md`, documentBody(markdown), "text/markdown;charset=utf-8");
}

export function hasTables(markdown: string) {
  return parseBlocks(documentBody(markdown)).some((b) => b.type === "table");
}
