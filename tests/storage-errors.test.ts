import { afterEach, describe, expect, it, vi } from "vitest";

// Store Blob yang menolak semua akses (meniru token salah di produksi).
vi.mock("@vercel/blob", async (orig) => {
  const actual = await orig<Record<string, unknown>>();
  class BlobAccessError extends Error {
    constructor() {
      super("Vercel Blob: Access denied, please provide a valid token for this resource. token=vercel_blob_rw_RAHASIA123");
      this.name = "BlobAccessError";
    }
  }
  const fail = async () => {
    throw new BlobAccessError();
  };
  return { ...actual, get: fail, put: fail, head: fail, del: fail };
});

const { connectMcp, HEADER_RE } = await import("./helpers");
const store = await import("@/lib/project-store");

afterEach(() => {
  process.env.BLOB_READ_WRITE_TOKEN = "";
});

describe("galat penyimpanan menyebut penyebab asli", () => {
  it("describeStorageError: penyebab + nama galat + cara perbaiki, token disensor", () => {
    const e = Object.assign(new Error("Cannot use private access on a public store"), { name: "BlobError" });
    expect(store.describeStorageError(e)).toMatch(/store Vercel Blob harus bertipe Private/);
    const nf = Object.assign(new Error("store not found"), { name: "BlobStoreNotFoundError" });
    expect(store.describeStorageError(nf)).toMatch(/Store Vercel Blob tidak ditemukan[\s\S]*BlobStoreNotFoundError[\s\S]*deploy ulang/);
    const leak = store.describeStorageError(new Error("x vercel_blob_rw_ABC_def123 y"));
    expect(leak).not.toContain("ABC_def123");
  });

  it("save_result & server_info lewat MCP: penyebab terbaca, bukan sekadar 'gagal mengakses'", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_tes_rahasia";
    const mcp = await connectMcp();
    const res = (await mcp.client.callTool({
      name: "jorgtech_save_result",
      arguments: { proyek_id: "Apa saja", judul: "x", fileName: "x.md", konten: "x" },
    })) as { content: { text: string }[]; isError?: boolean };
    const text = res.content[0].text.replace(HEADER_RE, "");
    expect(res.isError).toBe(true);
    expect(text).toMatch(/Penyebab: Akses ke Vercel Blob ditolak[\s\S]*BlobAccessError/);
    expect(text).not.toContain("RAHASIA123");

    const info = JSON.parse(((await mcp.client.callTool({ name: "jorgtech_server_info", arguments: {} })) as { content: { text: string }[] }).content[0].text.replace(HEADER_RE, ""));
    expect(info.penyimpanan_proyek).toMatchObject({ aktif: false, status: expect.stringMatching(/ditolak/) });
    expect(info.jumlah_tool).toBe(info.tools.length);
    expect(info.catatan_klien).toMatch(/menyambungkan ulang konektor/);
    await mcp.close();
  });

  it("tanpa token: status 'Belum dihubungkan'", async () => {
    process.env.BLOB_READ_WRITE_TOKEN = "";
    expect(await store.storageStatus()).toMatchObject({ aktif: false, status: expect.stringMatching(/^Belum dihubungkan/) });
  });
});
