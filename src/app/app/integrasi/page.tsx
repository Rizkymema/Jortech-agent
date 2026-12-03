"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Check, Copy, KeyRound, Plug, RefreshCw, Search, Terminal } from "lucide-react";
import { DemoNotice, PageContainer, PageHeader } from "@/components/app/page-header";
import { McpGuide } from "@/components/app/mcp-guide";
import { connectors, type Connector } from "@/lib/data";
import { EMPTY_STRING, KEYS, usePersistentState } from "@/lib/store";
import { cn } from "@/lib/utils";

const NO_CONNECTED: string[] = [];
const CATEGORIES = ["Semua", ...Array.from(new Set(connectors.map((c) => c.category)))] as const;

function generateKey() {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return `jt_live_${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")}`;
}

const noopSubscribe = () => () => {};

/** Alamat situs ini (kosong saat render di server, supaya tidak beda dengan hasil di browser). */
function useOrigin() {
  return useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");
}

/** Apakah server MCP aktif (MCP_API_KEY terisi di server)? null selama belum diketahui. */
function useMcpEnabled() {
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let alive = true;
    fetch("/api/mcp/status", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<{ enabled?: boolean }>) : null))
      .then((data) => {
        if (alive && data) setEnabled(Boolean(data.enabled));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);
  return enabled;
}

export default function McpPage() {
  const [connected, setConnected] = usePersistentState<string[]>(KEYS.connectors, NO_CONNECTED);
  const [apiKey, setApiKey] = usePersistentState<string>(KEYS.mcpKey, EMPTY_STRING);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("Semua");
  const [pending, setPending] = useState<string | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [showAll, setShowAll] = useState(false);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return connectors.filter(
      (c) => (category === "Semua" || c.category === category) && (!q || `${c.name} ${c.description}`.toLowerCase().includes(q)),
    );
  }, [query, category]);

  function toggle(c: Connector) {
    if (connected.includes(c.id)) {
      setConnected(connected.filter((id) => id !== c.id));
      return;
    }
    setPending(c.id);
    window.setTimeout(() => {
      setConnected((prev) => (prev.includes(c.id) ? prev : [...prev, c.id]));
      setPending(null);
    }, 900);
  }

  const origin = useOrigin();
  const mcpEnabled = useMcpEnabled();
  const endpoint = `${origin}/api/mcp`;
  const masked = apiKey ? `${apiKey.slice(0, 12)}••••••••••••${apiKey.slice(-4)}` : "";

  return (
    <PageContainer>
      <PageHeader
        title="Integrasi & CLI"
        description="Sambungkan tools bisnismu ke agen AI, atau jadikan Claude mesin kreatif lewat server MCP pribadimu."
        eyebrow={<span className="rounded-md bg-azure/20 px-2 py-1 text-[12px] text-sky">Baru</span>}
      />

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="panel panel-glow rounded-3xl p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[15px] text-white">
              <Terminal className="size-4" /> Server MCP Jorgtech
            </div>
            {mcpEnabled !== null && (
              <span
                className={cn(
                  "rounded-md px-2 py-1 text-[11.5px]",
                  mcpEnabled ? "bg-emerald-400/15 text-emerald-300" : "bg-amber/15 text-amber",
                )}
              >
                {mcpEnabled ? "Aktif" : "Belum aktif"}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-[13.5px] text-muted">
            Sambungkan Claude atau AI lain yang mendukung MCP supaya bisa memakai agen, alat, dan studio Jorgtech.
          </p>
          {mcpEnabled === false && (
            <p className="mt-3 rounded-xl border border-amber/30 bg-amber/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-amber">
              MCP belum aktif di server ini. Buat kunci di samping, pasang sebagai environment variable{" "}
              <code className="font-mono">MCP_API_KEY</code> di hosting, lalu deploy ulang.
            </p>
          )}
          <CodeLine label="Endpoint" value={endpoint} />
          <CodeLine
            label="Perintah Claude Code"
            value={`claude mcp add --transport http jorgtech ${endpoint} --header "Authorization: Bearer <MCP_API_KEY>"`}
          />
        </div>

        <div className="panel rounded-3xl p-6">
          <div className="flex items-center gap-2 text-[15px] text-white">
            <KeyRound className="size-4" /> Kunci akses MCP
          </div>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
            Buat kunci acak, pasang sebagai <code className="font-mono text-[12px] text-sky">MCP_API_KEY</code> di environment hosting (Vercel →
            Settings → Environment Variables), lalu pakai kunci yang sama sebagai Bearer token di klien MCP. Kunci ini hanya
            tersimpan di perangkat ini; yang menentukan akses adalah nilai di server.
          </p>
          {apiKey ? (
            <>
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-white/10 bg-black/40 px-3 py-2.5 font-mono text-[12.5px] text-soft">
                <span className="flex-1 truncate">{revealed ? apiKey : masked}</span>
                <button onClick={() => setRevealed((v) => !v)} className="text-[12px] text-sky">
                  {revealed ? "Sembunyikan" : "Tampilkan"}
                </button>
                <CopyButton value={apiKey} />
              </div>
              <button
                onClick={() => {
                  if (window.confirm("Buat ulang API key? Kunci lama tidak bisa dipakai lagi.")) {
                    setApiKey(generateKey());
                    setRevealed(true);
                  }
                }}
                className="btn-ghost btn-sm mt-3"
              >
                <RefreshCw className="size-4" /> Buat ulang
              </button>
            </>
          ) : (
            <button
              onClick={() => {
                setApiKey(generateKey());
                setRevealed(true);
              }}
              className="btn-light btn-sm mt-4"
            >
              Buat API key
            </button>
          )}
        </div>
      </div>

      <McpGuide endpoint={endpoint} />

      <div className="mt-10">
        <DemoNotice>
          Server MCP di atas sudah nyata. Tombol Hubungkan pada konektor aplikasi di bawah masih simulasi dan hanya
          tersimpan di browser ini.
        </DemoNotice>
      </div>

      <div className="mt-10 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h3 className="text-[18px] text-white">
          Konektor <span className="text-muted">· {connected.length} aktif</span>
        </h3>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative sm:w-64">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Cari konektor..." className="input pl-10" />
          </div>
          <select value={category} onChange={(e) => setCategory(e.target.value as typeof category)} className="input sm:w-44" aria-label="Kategori">
            {CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {(showAll ? list : list.slice(0, 9)).map((c) => {
          const on = connected.includes(c.id);
          const loading = pending === c.id;
          return (
            <div key={c.id} className={cn("rounded-2xl border bg-[#05070b] p-5 transition", on ? "border-emerald-400/30" : "border-white/[0.07]")}>
              <div className="flex items-start gap-3">
                <div
                  className="grid size-11 shrink-0 place-items-center rounded-xl text-[13px] font-semibold"
                  style={{ color: c.color, background: `${c.color}1a`, boxShadow: `inset 0 0 0 1px ${c.color}33` }}
                >
                  {c.short}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[15px] text-white">{c.name}</div>
                  <div className="text-[12px] text-muted">{c.category}</div>
                </div>
                {on && (
                  <span className="flex items-center gap-1 rounded-md bg-emerald-400/15 px-2 py-1 text-[11.5px] text-emerald-300">
                    <Check className="size-3" /> Aktif
                  </span>
                )}
              </div>
              <p className="mt-3 text-[13.5px] text-muted">{c.description}</p>
              <button
                onClick={() => toggle(c)}
                disabled={loading}
                className={cn("mt-4 w-full", on ? "btn-ghost btn-sm" : "btn-light btn-sm")}
              >
                {loading ? (
                  <>
                    <RefreshCw className="size-4 animate-spin" /> Menghubungkan...
                  </>
                ) : on ? (
                  "Putuskan"
                ) : (
                  <>
                    <Plug className="size-4" /> Hubungkan
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
      {list.length > 9 && (
        <div className="mt-6 text-center">
          <button onClick={() => setShowAll((v) => !v)} className="btn-ghost btn-sm">
            {showAll ? "Tampilkan lebih sedikit" : `Tampilkan semua (${list.length})`}
          </button>
        </div>
      )}
    </PageContainer>
  );
}

function CodeLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="mt-4">
      <div className="mb-1.5 text-[12px] text-muted">{label}</div>
      <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5 font-mono text-[12.5px] text-soft">
        <span className="flex-1 overflow-x-auto whitespace-nowrap">{value}</span>
        <CopyButton value={value} />
      </div>
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      onClick={() => {
        void navigator.clipboard?.writeText(value).then(() => {
          setDone(true);
          window.setTimeout(() => setDone(false), 1400);
        });
      }}
      className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-white/10 hover:text-white"
      aria-label="Salin"
    >
      {done ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
    </button>
  );
}
