"use client";

import { Fragment, useState } from "react";
import { Check, Copy, Eye } from "lucide-react";

/**
 * Renderer markdown ringan untuk balasan AI (tanpa dangerouslySetInnerHTML).
 * Mendukung heading, list, tabel sederhana, blok kode, kutipan, garis, bold, italic, kode inline, dan tautan.
 */
export function Markdown({ text, onPreview }: { text: string; onPreview?: (code: string, lang: string) => void }) {
  const blocks = parseBlocks(text);
  return (
    <div className="prose-ai">
      {blocks.map((b, i) => (
        <Fragment key={i}>{renderBlock(b, onPreview)}</Fragment>
      ))}
    </div>
  );
}

/** Bahasa blok kode yang bisa dipratinjau langsung sebagai halaman. */
export const PREVIEWABLE = new Set(["html", "htm", "svg"]);

export type Block =
  | { type: "h"; level: number; text: string }
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "code"; text: string; lang: string }
  | { type: "quote"; text: string }
  | { type: "hr" }
  | { type: "table"; head: string[]; rows: string[][] };

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r/g, "").split("\n");
  const out: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (/^```/.test(line)) {
      const lang = line.replace(/^```/, "").trim().toLowerCase().split(/\s+/)[0] ?? "";
      const buf: string[] = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++;
      // Blok ```rencana ditampilkan sebagai kartu Rencana, bukan sebagai kode.
      if (lang !== "rencana") out.push({ type: "code", text: buf.join("\n"), lang });
      continue;
    }
    const h = /^(#{1,4})\s+(.*)$/.exec(line);
    if (h) {
      out.push({ type: "h", level: h[1].length, text: h[2] });
      i++;
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      out.push({ type: "hr" });
      i++;
      continue;
    }
    if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && /^\s*\|?\s*:?-{2,}/.test(lines[i + 1])) {
      const split = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = split(line);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) rows.push(split(lines[i++]));
      out.push({ type: "table", head, rows });
      continue;
    }
    if (/^\s*[-*•]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*•]\s+/, ""));
      out.push({ type: "ul", items });
      continue;
    }
    if (/^\s*\d+[.)]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) items.push(lines[i++].replace(/^\s*\d+[.)]\s+/, ""));
      out.push({ type: "ol", items });
      continue;
    }
    if (/^>\s?/.test(line)) {
      const buf: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) buf.push(lines[i++].replace(/^>\s?/, ""));
      out.push({ type: "quote", text: buf.join(" ") });
      continue;
    }
    if (!line.trim()) {
      i++;
      continue;
    }
    const buf: string[] = [line];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(#{1,4}\s|```|\s*[-*•]\s+|\s*\d+[.)]\s+|>\s?|\s*\|)/.test(lines[i])
    ) {
      buf.push(lines[i++]);
    }
    out.push({ type: "p", text: buf.join("\n") });
  }
  return out;
}

function renderBlock(b: Block, onPreview?: (code: string, lang: string) => void) {
  switch (b.type) {
    case "h": {
      const Tag = (b.level <= 1 ? "h1" : b.level === 2 ? "h2" : "h3") as "h1" | "h2" | "h3";
      return <Tag>{inline(b.text)}</Tag>;
    }
    case "p":
      return (
        <p>
          {b.text.split("\n").map((l, i) => (
            <Fragment key={i}>
              {i > 0 && <br />}
              {inline(l)}
            </Fragment>
          ))}
        </p>
      );
    case "ul":
      return (
        <ul>
          {b.items.map((it, i) => (
            <li key={i}>{inline(it)}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol>
          {b.items.map((it, i) => (
            <li key={i}>{inline(it)}</li>
          ))}
        </ol>
      );
    case "code":
      return <CodeBlock code={b.text} lang={b.lang} onPreview={onPreview} />;
    case "quote":
      return <blockquote className="border-l-2 border-flare/60 pl-3 text-soft">{inline(b.text)}</blockquote>;
    case "hr":
      return <hr />;
    case "table":
      return (
        <div className="overflow-x-auto">
          <table>
            <thead>
              <tr>
                {b.head.map((h, i) => (
                  <th key={i}>{inline(h)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j}>{inline(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

function inline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const re = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*)|(_[^_\s][^_]*_)|(\[[^\]]+\]\([^)\s]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let k = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) nodes.push(text.slice(last, m.index));
    const t = m[0];
    if (t.startsWith("`")) nodes.push(<code key={k++}>{t.slice(1, -1)}</code>);
    else if (t.startsWith("**")) nodes.push(<strong key={k++}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith("[")) {
      const lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(t);
      const href = lm?.[2] ?? "#";
      const safe = /^(https?:|mailto:|\/)/.test(href) ? href : "#";
      nodes.push(
        <a key={k++} href={safe} target="_blank" rel="noreferrer noopener">
          {lm?.[1]}
        </a>,
      );
    } else nodes.push(<em key={k++}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}

/** Blok kode dengan kepala: bahasa, Salin, dan Pratinjau untuk HTML/SVG. */
function CodeBlock({ code, lang, onPreview }: { code: string; lang: string; onPreview?: (code: string, lang: string) => void }) {
  const [copied, setCopied] = useState(false);
  const previewable = Boolean(onPreview) && (PREVIEWABLE.has(lang) || /^\s*(<!doctype html|<html[\s>])/i.test(code));
  return (
    <div className="not-prose overflow-hidden rounded-xl border border-white/[0.08] bg-[#05070b]">
      <div className="flex items-center justify-between border-b border-white/[0.06] px-3 py-1.5 text-[11.5px] text-muted">
        <span className="font-mono">{lang || "kode"}</span>
        <span className="flex items-center gap-1">
          {previewable && (
            <button
              onClick={() => onPreview?.(code, lang || "html")}
              className="flex items-center gap-1 rounded-md bg-sky/15 px-2 py-0.5 text-sky hover:bg-sky/25"
            >
              <Eye className="size-3.5" /> Pratinjau
            </button>
          )}
          <button
            onClick={() => {
              void navigator.clipboard?.writeText(code).then(() => {
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1400);
              });
            }}
            className="flex items-center gap-1 rounded-md px-2 py-0.5 hover:bg-white/10 hover:text-white"
          >
            {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />} {copied ? "Tersalin" : "Salin"}
          </button>
        </span>
      </div>
      <pre className="!m-0 max-h-[420px] !rounded-none !border-0">
        <code>{code}</code>
      </pre>
    </div>
  );
}
