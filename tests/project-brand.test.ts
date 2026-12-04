import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Penyimpanan Vercel Blob tiruan di memori: data sungguhan tidak tersentuh.
vi.mock("@vercel/blob", async (orig) => (await import("./helpers")).memoryBlob(await orig<Record<string, unknown>>()));

const { connectMcp, HEADER_RE } = await import("./helpers");
const store = await import("@/lib/project-store");

const PNG = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
const WOFF2 = Buffer.from("wOF2 font palsu untuk tes").toString("base64");

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
const call = async (name: string, args: Record<string, unknown>) => {
  const res = (await mcp.client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean };
  const text = res.content[0].text;
  expect(HEADER_RE.test(text), text.slice(0, 120)).toBe(true);
  return { text: text.replace(HEADER_RE, ""), isError: Boolean(res.isError) };
};

beforeAll(async () => {
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_tes_rahasia";
  mcp = await connectMcp();
  await call("jorgtech_project_create", { name: "Webinar AI", description: "Webinar AI untuk pemilik bisnis" });
});
afterAll(async () => {
  await mcp.close();
  process.env.BLOB_READ_WRITE_TOKEN = "";
});

describe("jorgtech_project_update & detail", () => {
  it("menyimpan warna per peran, nada, fakta, font, dan logo", async () => {
    const { text, isError } = await call("jorgtech_project_update", {
      proyek: "webinar ai",
      nada: "santai, hangat, pakai kamu",
      warna: { latar: "#0b0f1a", utama: "#ff8a1f", cta: "#22c55e", teks: "#ffffff" },
      fakta: { tanggal_webinar: "12 Januari 2027", jam: "19.00 WIB", harga: "Rp99.000", link_daftar: "https://contoh.test/daftar" },
      aset: [
        { nama: "Inter Bold", tipe: "font", fileName: "inter-bold.woff2", contentBase64: WOFF2 },
        { nama: "Logo", tipe: "logo", fileName: "logo.png", contentBase64: PNG },
      ],
    });
    expect(isError, text).toBe(false);
    expect(text).toContain("Latar #0B0F1A");
    expect(text).toContain("Tombol/CTA #22C55E");
    expect(text).toContain("- harga: Rp99.000");
    expect(text).toMatch(/font "Inter Bold" \(`aset_/);
    const detail = await call("jorgtech_project_detail", { proyek: "Webinar AI" });
    expect(detail.text).toContain("Nada bahasa: santai, hangat, pakai kamu");
    expect(detail.text).toContain("- tanggal_webinar: 12 Januari 2027");
  });

  it("menolak warna dan kunci fakta yang tidak valid", async () => {
    expect((await call("jorgtech_project_update", { proyek: "Webinar AI", warna: { latar: "merah" } })).isError).toBe(true);
    expect((await call("jorgtech_project_update", { proyek: "Webinar AI", fakta: { "Tanggal Webinar": "x" } })).isError).toBe(true);
  });

  it("menolak aset bertipe salah", async () => {
    const res = await call("jorgtech_project_update", { proyek: "Webinar AI", aset: [{ nama: "x", tipe: "font", fileName: "x.png", contentBase64: PNG }] });
    expect(res.isError).toBe(true);
    expect(res.text).toMatch(/Font harus/);
  });

  it("fakta bernilai null dihapus", async () => {
    await call("jorgtech_project_update", { proyek: "Webinar AI", fakta: { jam: null } });
    const detail = await call("jorgtech_project_detail", { proyek: "Webinar AI" });
    expect(detail.text).not.toContain("- jam:");
    expect(detail.text).toContain("- harga: Rp99.000");
  });
});

describe("jorgtech_project_asset", () => {
  it("font sebagai data: URI + @font-face", async () => {
    const { text } = await call("jorgtech_project_asset", { proyek: "Webinar AI", aset: "Inter Bold" });
    expect(text).toContain(`@font-face { font-family: "Inter Bold"; src: url("data:font/woff2;base64,${WOFF2}") format("woff2"); }`);
  });

  it("logo sebagai data: URI <img>", async () => {
    const { text } = await call("jorgtech_project_asset", { proyek: "Webinar AI", aset: "logo.png" });
    expect(text).toContain(`<img src="data:image/png;base64,${PNG}"`);
  });
});

describe("blok Data proyek di brief", () => {
  it("brief dengan proyek memuat brand, fakta, dan aturan placeholder", async () => {
    const { text } = await call("jorgtech_kerjakan", { tugas: "buat video iklan webinar 30 detik 9:16", proyek: "Webinar AI" });
    expect(text).toContain("## Data proyek: Webinar AI");
    expect(text).toContain("- tanggal_webinar: 12 Januari 2027");
    expect(text).toContain("Utama #FF8A1F");
    expect(text).toMatch(/\[NAMA_FAKTA\]/);
    expect(text).toContain("jorgtech_project_asset");
    // Data proyek berada sebelum job desk agen.
    expect(text.indexOf("## Data proyek")).toBeLessThan(text.indexOf("## Peran & pedoman"));
  });

  it("semua tool brief menerima proyek", async () => {
    for (const [name, args] of [
      ["jorgtech_ask_agent", { agent: "kartika", message: "copy iklan" }],
      ["jorgtech_run_tool", { tool: "caption", inputs: { produk: "Webinar", gaya: "Santai" } }],
      ["jorgtech_campaign", { product: "Webinar AI" }],
      ["jorgtech_storyboard", { logline: "Pemilik bisnis menemukan AI" }],
    ] as const) {
      const { text } = await call(name, { ...args, proyek: "Webinar AI" });
      expect(text, name).toContain("- harga: Rp99.000");
    }
  });

  it("tanpa proyek: catatan + aturan placeholder; proyek tak dikenal: diberi tahu", async () => {
    expect((await call("jorgtech_kerjakan", { tugas: "caption promo" })).text).toContain("Tidak ada proyek dipilih");
    expect((await call("jorgtech_kerjakan", { tugas: "caption promo", proyek: "proyek-hantu" })).text).toContain('Proyek "proyek-hantu" tidak ditemukan');
  });
});

describe("simpan dari dashboard", () => {
  it("PUT proyek memperbarui fakta tanpa menghapus aset dan hasil dari server", async () => {
    const p = store.findProject(await store.listProjects(), "Webinar AI")!;
    await store.saveResult({ project: p.id, title: "Hasil", fileName: "a.md", content: "# a", source: "mcp" });
    const saved = await store.saveProject({ ...p, fakta: { ...p.fakta, kuota: "100 kursi" }, brand: { ...p.brand, aset: [] }, results: [] });
    expect(saved.fakta?.kuota).toBe("100 kursi");
    expect(saved.brand?.aset?.length).toBe(2);
    expect(saved.results?.length).toBe(1);
  });

  it("PUT dengan warna tidak valid ditolak", async () => {
    const p = store.findProject(await store.listProjects(), "Webinar AI")!;
    await expect(store.saveProject({ ...p, brand: { ...p.brand, warna: { latar: "biru" } } })).rejects.toThrow(/hex/);
  });

  it("hapus aset menghapus file dari penyimpanan", async () => {
    const p = store.findProject(await store.listProjects(), "Webinar AI")!;
    const logo = p.brand!.aset!.find((a) => a.tipe === "logo")!;
    await store.deleteBrandAsset(p.id, logo.id);
    expect(await store.readBrandAsset(p.id, logo.id)).toBeNull();
  });
});
