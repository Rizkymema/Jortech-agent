"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FileType2,
  Monitor,
  Printer,
  Sheet,
  Smartphone,
  Tablet,
  X,
} from "lucide-react";
import { SaveToProject } from "@/components/app/save-to-project";
import { documentBody, fileSlug, previewDocument, type Artifact } from "@/lib/artifacts";
import { documentHtml, downloadText, exportCsv, exportDocx, exportMarkdown, hasTables, printDocument } from "@/lib/export-doc";
import { KEYS, usePersistentState } from "@/lib/store";
import { cn } from "@/lib/utils";

export type PanelState = { kind: "artifact"; artifact: Artifact } | { kind: "doc"; text: string; title: string };

const DEVICES = [
  { id: "desktop", label: "Desktop", icon: Monitor, width: "100%" },
  { id: "tablet", label: "Tablet", icon: Tablet, width: "768px" },
  { id: "mobile", label: "HP", icon: Smartphone, width: "390px" },
] as const;

/** Panel di samping chat (layar penuh di HP): pratinjau halaman HTML/SVG atau dokumen siap unduh. */
/**
 * `fill`: isi penuh wadahnya (dipakai di modal halaman proyek), tanpa pegangan geser.
 * `agentId`: bila diisi, tampil tombol "Simpan ke proyek" (hasil dari chat agen).
 */
export function ArtifactPanel({ state, onClose, fill, agentId }: { state: PanelState; onClose: () => void; fill?: boolean; agentId?: string }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Lebar panel di layar lebar: bisa digeser lewat garis di tepi kiri, diingat di browser.
  const [savedWidth, setSavedWidth] = usePersistentState<number>(KEYS.panelWidth, 0);
  const [dragWidth, setDragWidth] = useState<number | null>(null);
  const dragging = dragWidth !== null;
  const width = dragWidth ?? savedWidth;
  const latest = useRef(0);

  const clamp = (w: number) => Math.round(Math.min(Math.max(w, MIN_PANEL), Math.max(MIN_PANEL, window.innerWidth - MIN_CHAT)));

  return (
    <aside
      className={cn(
        fill
          ? "@container relative flex h-full w-full flex-col bg-[#05070b]"
          : "@container fixed inset-0 z-[80] flex flex-col bg-[#05070b] lg:relative lg:inset-auto lg:z-auto lg:shrink-0 lg:border-l lg:border-white/[0.06]",
        !fill && (width ? "lg:w-[var(--panel-w)]" : "lg:w-[48%]"),
      )}
      style={width ? ({ "--panel-w": `${width}px` } as React.CSSProperties) : undefined}
      aria-label="Pratinjau hasil"
    >
      {/* pegangan geser (layar lebar) */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Geser untuk mengubah lebar panel"
        title="Geser untuk mengubah lebar · klik dua kali untuk ukuran bawaan"
        tabIndex={0}
        className={cn("group absolute inset-y-0 -left-1.5 z-10 hidden w-3 cursor-col-resize", !fill && "lg:block")}
        onPointerDown={(e) => {
          e.preventDefault();
          e.currentTarget.setPointerCapture(e.pointerId);
          latest.current = clamp(window.innerWidth - e.clientX);
          setDragWidth(latest.current);
        }}
        onPointerMove={(e) => {
          if (!dragging) return;
          latest.current = clamp(window.innerWidth - e.clientX);
          setDragWidth(latest.current);
        }}
        onPointerUp={() => {
          if (!dragging) return;
          setSavedWidth(latest.current);
          setDragWidth(null);
        }}
        onDoubleClick={() => setSavedWidth(0)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          const current = width || e.currentTarget.parentElement!.getBoundingClientRect().width;
          setSavedWidth(clamp(current + (e.key === "ArrowLeft" ? 40 : -40)));
        }}
      >
        <span
          className={cn(
            "absolute inset-y-0 left-1/2 w-px -translate-x-1/2 transition-colors",
            dragging ? "bg-sky" : "bg-transparent group-hover:bg-sky/60 group-focus-visible:bg-sky/60",
          )}
        />
      </div>
      {/* selama menggeser, iframe tidak boleh menangkap gerakan mouse */}
      {dragging && <div className="fixed inset-0 z-[90] cursor-col-resize" />}
      {state.kind === "artifact" ? (
        <HtmlArtifact artifact={state.artifact} onClose={onClose} agentId={agentId} />
      ) : (
        <DocArtifact text={state.text} title={state.title} onClose={onClose} agentId={agentId} />
      )}
    </aside>
  );
}

const MIN_PANEL = 360;
const MIN_CHAT = 380;

function PanelHeader({ icon, title, subtitle, onClose, children }: { icon: React.ReactNode; title: string; subtitle: string; onClose: () => void; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 border-b border-white/[0.06] px-3 py-2.5">
      <div className="flex min-w-0 flex-1 items-center gap-2.5">
        <span className="hidden size-8 shrink-0 place-items-center rounded-lg bg-white/[0.05] text-soft @xl:grid">{icon}</span>
        <div className="min-w-0">
          <div className="truncate text-[14px] text-white" title={title}>{title}</div>
          <div className="truncate text-[11.5px] text-muted">{subtitle}</div>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-0.5">{children}</div>
      <button onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white" aria-label="Tutup pratinjau" title="Tutup (Esc)">
        <X className="size-4" />
      </button>
    </div>
  );
}

function IconButton({ onClick, label, children, active }: { onClick: () => void; label: string; children: React.ReactNode; active?: boolean }) {
  return (
    <button
      onClick={onClick}
      title={label}
      aria-label={label}
      className={cn(
        "flex h-8 shrink-0 items-center gap-1.5 rounded-lg px-2 text-[12.5px] transition",
        active ? "bg-white text-black" : "text-soft hover:bg-white/[0.06] hover:text-white",
      )}
    >
      {children}
    </button>
  );
}

function HtmlArtifact({ artifact, onClose, agentId }: { artifact: Artifact; onClose: () => void; agentId?: string }) {
  const [tab, setTab] = useState<"preview" | "code">("preview");
  const [device, setDevice] = useState<(typeof DEVICES)[number]["id"]>("desktop");
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => previewDocument(artifact), [artifact]);
  const ext = artifact.kind === "svg" ? "svg" : "html";
  const width = DEVICES.find((d) => d.id === device)!.width;

  return (
    <>
      <PanelHeader
        icon={<Eye className="size-4" />}
        title={artifact.title}
        subtitle={artifact.kind === "svg" ? "Gambar SVG" : "Halaman HTML"}
        onClose={onClose}
      >
        <IconButton onClick={() => setTab("preview")} label="Pratinjau" active={tab === "preview"}>
          <Eye className="size-3.5" /> <span className="hidden @lg:inline">Pratinjau</span>
        </IconButton>
        <IconButton onClick={() => setTab("code")} label="Kode" active={tab === "code"}>
          <Code2 className="size-3.5" /> <span className="hidden @lg:inline">Kode</span>
        </IconButton>
        <span className="mx-1 hidden h-5 w-px bg-white/10 @md:block" />
        {agentId !== undefined && (
          <SaveToProject
            compact
            className="h-8 rounded-lg px-2"
            payload={() => ({
              title: artifact.title,
              fileName: `${fileSlug(artifact.title)}.${artifact.kind === "svg" ? "svg" : "html"}`,
              content: artifact.kind === "svg" ? artifact.code : previewDocument(artifact),
              mimeType: artifact.kind === "svg" ? "image/svg+xml" : "text/html",
              agentId: agentId || undefined,
            })}
          />
        )}
        <IconButton
          onClick={() => {
            void navigator.clipboard?.writeText(artifact.code).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            });
          }}
          label="Salin kode"
        >
          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
        </IconButton>
        <IconButton onClick={() => downloadText(`${fileSlug(artifact.title)}.${ext}`, artifact.kind === "svg" ? artifact.code : html, artifact.kind === "svg" ? "image/svg+xml" : "text/html;charset=utf-8")} label={`Unduh .${ext}`}>
          <Download className="size-3.5" />
        </IconButton>
        <IconButton
          onClick={() => {
            const url = URL.createObjectURL(new Blob([html], { type: "text/html;charset=utf-8" }));
            window.open(url, "_blank", "noopener");
            window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
          }}
          label="Buka di tab baru"
        >
          <ExternalLink className="size-3.5" />
        </IconButton>
      </PanelHeader>

      {tab === "preview" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex items-center justify-center gap-1 border-b border-white/[0.06] py-1.5">
            {DEVICES.map((d) => (
              <IconButton key={d.id} onClick={() => setDevice(d.id)} label={d.label} active={device === d.id}>
                <d.icon className="size-3.5" /> <span className="hidden @md:inline">{d.label}</span>
              </IconButton>
            ))}
          </div>
          <div className="min-h-0 flex-1 overflow-auto bg-[#11141b] p-3">
            {/* sandbox tanpa allow-same-origin: skrip halaman tidak bisa membaca data situs ini */}
            <iframe
              title={artifact.title}
              srcDoc={html}
              sandbox="allow-scripts allow-forms allow-popups allow-modals"
              className="mx-auto h-full min-h-[480px] rounded-lg border border-white/10 bg-white transition-[width]"
              style={{ width, maxWidth: "100%" }}
            />
          </div>
        </div>
      ) : (
        <pre className="min-h-0 flex-1 overflow-auto bg-black/60 p-4 font-mono text-[12.5px] leading-relaxed text-soft">
          <code>{artifact.code}</code>
        </pre>
      )}
    </>
  );
}

function DocArtifact({ text, title, onClose, agentId }: { text: string; title: string; onClose: () => void; agentId?: string }) {
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => documentHtml(text, title), [text, title]);
  const tables = useMemo(() => hasTables(text), [text]);

  return (
    <>
      <PanelHeader icon={<FileText className="size-4" />} title={title} subtitle="Dokumen · siap diunduh" onClose={onClose}>
        {agentId !== undefined && (
          <SaveToProject
            compact
            className="h-8 rounded-lg px-2"
            payload={() => ({
              title,
              fileName: `${fileSlug(title)}.md`,
              content: documentBody(text),
              mimeType: "text/markdown",
              agentId: agentId || undefined,
            })}
          />
        )}
        <IconButton onClick={() => printDocument(text, title)} label="Simpan PDF">
          <Printer className="size-3.5" /> <span className="hidden @md:inline">PDF</span>
        </IconButton>
        <IconButton
          onClick={() => {
            setBusy(true);
            void exportDocx(text, title).finally(() => setBusy(false));
          }}
          label="Unduh Word (.docx)"
        >
          <FileType2 className="size-3.5" /> <span className="hidden @md:inline">{busy ? "Membuat..." : "Word"}</span>
        </IconButton>
        {tables && (
          <IconButton onClick={() => exportCsv(text, title)} label="Unduh tabel (CSV/Excel)">
            <Sheet className="size-3.5" /> <span className="hidden @md:inline">Excel</span>
          </IconButton>
        )}
        <IconButton onClick={() => exportMarkdown(text, title)} label="Unduh Markdown">
          <Download className="size-3.5" /> <span className="hidden @md:inline">.md</span>
        </IconButton>
        <IconButton
          onClick={() => {
            void navigator.clipboard?.writeText(text).then(() => {
              setCopied(true);
              window.setTimeout(() => setCopied(false), 1400);
            });
          }}
          label="Salin teks"
        >
          {copied ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
        </IconButton>
      </PanelHeader>
      <div className="min-h-0 flex-1 overflow-auto bg-[#11141b] p-4 md:p-6">
        <iframe
          title={title}
          srcDoc={html}
          sandbox=""
          className="mx-auto block min-h-[1000px] w-full max-w-[794px] rounded-md bg-white shadow-[0_20px_60px_-20px_rgb(0_0_0/0.8)]"
          style={{ height: "calc(100vh - 140px)" }}
        />
      </div>
    </>
  );
}

/** Tombol ekspor ringkas untuk hasil Studio dan Alat (tanpa panel). */
export function DocumentActions({ text, title }: { text: string; title: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-1">
      <IconButton onClick={() => printDocument(text, title)} label="Simpan PDF">
        <Printer className="size-3.5" /> PDF
      </IconButton>
      <IconButton
        onClick={() => {
          setBusy(true);
          void exportDocx(text, title).finally(() => setBusy(false));
        }}
        label="Unduh Word (.docx)"
      >
        <FileType2 className="size-3.5" /> {busy ? "..." : "Word"}
      </IconButton>
      {hasTables(text) && (
        <IconButton onClick={() => exportCsv(text, title)} label="Unduh tabel (CSV/Excel)">
          <Sheet className="size-3.5" /> Excel
        </IconButton>
      )}
    </div>
  );
}
