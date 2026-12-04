"use client";

import { useMemo, useRef, useState } from "react";
import { Check, ImageIcon, Plus, Trash2, Type, Upload } from "lucide-react";
import { COLOR_ROLES, COLOR_ROLE_LABEL, FACT_KEY_RE, HEX_RE, type BrandAssetKind, type ColorRole, type Project } from "@/lib/projects";
import { DEFAULT_GENERATOR, GENERATORS, MEDIA_KINDS, MEDIA_KIND_LABEL, generatorById, type MediaKind } from "@/lib/media-generators";
import { refreshProjects } from "@/lib/use-projects";
import { cn } from "@/lib/utils";

type FactRow = { key: string; value: string };

/** Ubah teks bebas jadi kunci fakta yang valid (tanggal webinar → tanggal_webinar). */
const toKey = (s: string) =>
  s
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .replace(/^[^a-z]+/, "")
    .slice(0, 40);

export function ProjectBrand({
  project,
  set,
  storage,
}: {
  project: Project;
  set: (fn: (p: Project) => Project) => void;
  storage: "loading" | "server" | "local";
}) {
  const [nada, setNada] = useState(project.brand?.nada ?? "");
  const [warna, setWarna] = useState<Partial<Record<ColorRole, string>>>(project.brand?.warna ?? {});
  const [facts, setFacts] = useState<FactRow[]>(() => Object.entries(project.fakta ?? {}).map(([key, value]) => ({ key, value })));
  const [gen, setGen] = useState<Partial<Record<MediaKind, string>>>(project.generator ?? {});
  const [saved, setSaved] = useState(false);

  const errors = useMemo(() => {
    const e: string[] = [];
    for (const r of COLOR_ROLES) if (warna[r] && !HEX_RE.test(warna[r]!)) e.push(`Warna ${COLOR_ROLE_LABEL[r]} harus #RRGGBB.`);
    const keys = facts.filter((f) => f.key.trim()).map((f) => f.key);
    for (const k of keys) if (!FACT_KEY_RE.test(k)) e.push(`Kunci "${k}" tidak valid (huruf kecil, angka, garis bawah).`);
    if (new Set(keys).size !== keys.length) e.push("Ada kunci fakta yang sama.");
    return e;
  }, [warna, facts]);

  function save() {
    if (errors.length) return;
    const fakta = Object.fromEntries(facts.filter((f) => f.key.trim() && f.value.trim()).map((f) => [f.key, f.value.trim()]));
    const cleanWarna = Object.fromEntries(Object.entries(warna).filter(([, v]) => v)) as Partial<Record<ColorRole, string>>;
    const generator = Object.fromEntries(Object.entries(gen).filter(([k, v]) => v && v !== DEFAULT_GENERATOR[k as MediaKind])) as Partial<Record<MediaKind, string>>;
    set((p) => ({ ...p, brand: { ...(p.brand ?? {}), nada: nada.trim(), warna: cleanWarna }, fakta, generator }));
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  }

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="panel rounded-3xl p-6">
        <h3 className="text-[16px] text-white">Warna brand</h3>
        <p className="mt-1 text-[13px] text-muted">Dipakai agen untuk halaman, iklan, dan video proyek ini.</p>
        <div className="mt-4 space-y-2.5">
          {COLOR_ROLES.map((r) => (
            <label key={r} className="flex items-center gap-3">
              <span className="w-24 shrink-0 text-[13px] text-soft">{COLOR_ROLE_LABEL[r]}</span>
              <input
                type="color"
                value={HEX_RE.test(warna[r] ?? "") ? warna[r] : "#000000"}
                onChange={(e) => setWarna((w) => ({ ...w, [r]: e.target.value.toUpperCase() }))}
                className="size-9 shrink-0 cursor-pointer rounded-lg border border-white/10 bg-transparent"
                aria-label={`Warna ${COLOR_ROLE_LABEL[r]}`}
              />
              <input
                value={warna[r] ?? ""}
                onChange={(e) => setWarna((w) => ({ ...w, [r]: e.target.value.trim() }))}
                placeholder="#RRGGBB"
                className="input !h-9 flex-1 font-mono text-[13px]"
              />
            </label>
          ))}
        </div>

        <h3 className="mt-6 text-[16px] text-white">Nada bahasa</h3>
        <textarea
          value={nada}
          onChange={(e) => setNada(e.target.value)}
          rows={3}
          placeholder="Contoh: santai dan hangat, pakai 'kamu', hindari istilah teknis"
          className="input mt-2 !h-auto py-2"
        />
      </section>

      <section className="panel rounded-3xl p-6">
        <h3 className="text-[16px] text-white">Fakta proyek</h3>
        <p className="mt-1 text-[13px] text-muted">
          Agen wajib memakai fakta ini apa adanya (tanggal, harga, link). Fakta yang tidak ada akan ditulis sebagai [NAMA_FAKTA].
        </p>
        <div className="mt-4 space-y-2">
          {facts.map((f, i) => (
            <div key={i} className="flex gap-2">
              <input
                value={f.key}
                onChange={(e) => setFacts((list) => list.map((x, j) => (j === i ? { ...x, key: toKey(e.target.value) || e.target.value.toLowerCase() } : x)))}
                placeholder="tanggal_webinar"
                className="input !h-9 w-40 shrink-0 font-mono text-[12.5px]"
              />
              <input
                value={f.value}
                onChange={(e) => setFacts((list) => list.map((x, j) => (j === i ? { ...x, value: e.target.value } : x)))}
                placeholder="12 Januari 2027, 19.00 WIB"
                className="input !h-9 flex-1 text-[13px]"
              />
              <button onClick={() => setFacts((list) => list.filter((_, j) => j !== i))} className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white" aria-label="Hapus fakta">
                <Trash2 className="size-4" />
              </button>
            </div>
          ))}
          <button onClick={() => setFacts((list) => [...list, { key: "", value: "" }])} className="btn-ghost btn-sm">
            <Plus className="size-4" /> Tambah fakta
          </button>
        </div>
      </section>

      <section className="panel rounded-3xl p-6 lg:col-span-2">
        <h3 className="text-[16px] text-white">Generator media</h3>
        <p className="mt-1 text-[13px] text-muted">
          Alat yang dipakai agen saat membuat video, gambar, suara, dan musik lewat MCP. Semua berjalan di komputer kamu dengan akun kamu sendiri; kredit Jorgtech tidak terpakai.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {MEDIA_KINDS.map((k) => {
            const current = gen[k] ?? DEFAULT_GENERATOR[k];
            return (
              <label key={k} className="block">
                <span className="text-[13px] text-soft">{MEDIA_KIND_LABEL[k]}</span>
                <select value={current} onChange={(e) => setGen((g) => ({ ...g, [k]: e.target.value }))} className="input mt-1.5 !h-9 w-full text-[13px]">
                  {GENERATORS.filter((g) => g.jenis.includes(k)).map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.nama}
                      {g.id === DEFAULT_GENERATOR[k] ? " (bawaan)" : ""}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[12px] leading-snug text-muted">{generatorById(current)?.biaya}</span>
              </label>
            );
          })}
        </div>
      </section>

      <div className="flex flex-wrap items-center gap-3 lg:col-span-2">
        <button onClick={save} disabled={errors.length > 0} className="btn-glow btn-sm">
          {saved ? <Check className="size-4" /> : null} {saved ? "Tersimpan" : "Simpan brand, fakta & generator"}
        </button>
        {errors.map((e) => (
          <span key={e} className="text-[13px] text-red-300">
            {e}
          </span>
        ))}
      </div>

      <BrandAssets project={project} storage={storage} />
    </div>
  );
}

function BrandAssets({ project, storage }: { project: Project; storage: "loading" | "server" | "local" }) {
  const [tipe, setTipe] = useState<BrandAssetKind>("logo");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const aset = project.brand?.aset ?? [];
  const url = (id: string) => `/api/projects/${encodeURIComponent(project.id)}/assets/${encodeURIComponent(id)}`;

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      if (file.size > 2 * 1024 * 1024) throw new Error("Maksimal 2 MB per aset.");
      const buf = new Uint8Array(await file.arrayBuffer());
      let bin = "";
      for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      const res = await fetch(`/api/projects/${encodeURIComponent(project.id)}/assets`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nama: file.name.replace(/\.[^.]+$/, ""), tipe, fileName: file.name, contentBase64: btoa(bin), mimeType: file.type || undefined }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Gagal mengunggah.");
      await refreshProjects();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove(id: string) {
    if (!window.confirm("Hapus aset ini dari proyek?")) return;
    await fetch(url(id), { method: "DELETE" });
    await refreshProjects();
  }

  return (
    <section className="panel rounded-3xl p-6 lg:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-[16px] text-white">Font & logo</h3>
          <p className="mt-1 text-[13px] text-muted">Disematkan agen sebagai data: URI di halaman dan video (tanpa request jaringan). Maks 2 MB per file.</p>
        </div>
        {storage === "server" && (
          <div className="flex items-center gap-2">
            <select value={tipe} onChange={(e) => setTipe(e.target.value as BrandAssetKind)} className="h-9 rounded-xl border border-white/10 bg-white/[0.03] px-3 text-[13px] text-soft">
              <option value="logo" className="bg-black">Logo</option>
              <option value="font" className="bg-black">Font (.woff2)</option>
              <option value="gambar" className="bg-black">Gambar</option>
            </select>
            <input
              ref={input}
              type="file"
              accept={tipe === "font" ? ".woff2,.woff,.ttf,.otf" : ".png,.jpg,.jpeg,.webp,.svg"}
              className="hidden"
              onChange={(e) => e.target.files?.[0] && void upload(e.target.files[0])}
            />
            <button onClick={() => input.current?.click()} disabled={busy} className="btn-light btn-sm">
              <Upload className="size-4" /> {busy ? "Mengunggah..." : "Unggah"}
            </button>
          </div>
        )}
      </div>
      {storage !== "server" && (
        <p className="mt-4 rounded-xl border border-amber/30 bg-amber/10 p-3 text-[13px] text-soft">
          Unggah aset butuh penyimpanan server (Vercel Blob). Warna, nada, dan fakta tetap bisa disimpan.
        </p>
      )}
      {error && <p className="mt-3 text-[13px] text-red-300">{error}</p>}
      {aset.length > 0 && (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {aset.map((a) => (
            <li key={a.id} className="flex items-center gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-3">
              <span className={cn("grid size-12 shrink-0 place-items-center overflow-hidden rounded-xl bg-white/[0.06] text-soft")}>
                {a.tipe === "font" ? (
                  <Type className="size-5" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url(a.id)} alt={a.nama} className="max-h-full max-w-full object-contain" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[14px] text-white">{a.nama}</div>
                <div className="truncate text-[12px] text-muted">
                  {a.tipe} · {a.fileName} · <code className="text-sky">{a.id}</code>
                </div>
              </div>
              <button onClick={() => void remove(a.id)} className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-red-400/10 hover:text-red-200" aria-label="Hapus aset">
                <Trash2 className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {aset.length === 0 && storage === "server" && (
        <p className="mt-4 flex items-center gap-2 text-[13px] text-muted">
          <ImageIcon className="size-4" /> Belum ada aset.
        </p>
      )}
    </section>
  );
}
