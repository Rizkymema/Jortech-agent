import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("@vercel/blob", async (orig) => (await import("./helpers")).memoryBlob(await orig<Record<string, unknown>>()));
vi.mock("next/server", async (orig) => ({ ...(await orig<object>()), connection: async () => {} }));

const { connectMcp, HEADER_RE, signedTokens } = await import("./helpers");
const blob = (await import("@vercel/blob")) as unknown as { put: (p: string, b: Buffer, o: object) => Promise<unknown> };
const store = await import("@/lib/project-store");
const { GET: publicPage } = await import("@/app/p/[slug]/route");

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
let projectId = "";
const call = async (name: string, args: Record<string, unknown>) => {
  const res = (await mcp.client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean };
  const text = res.content[0].text;
  expect(HEADER_RE.test(text), text.slice(0, 120)).toBe(true);
  return { text: text.replace(HEADER_RE, ""), isError: Boolean(res.isError) };
};
const idOf = (text: string) => /id `(res_[a-z0-9]+)`/.exec(text)?.[1] ?? "";
const page = (slug: string) => publicPage(new Request(`http://localhost/p/${slug}`), { params: Promise.resolve({ slug }) } as never);

beforeAll(async () => {
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_tes_rahasia";
  process.env.SITE_URL = "https://contoh.jorgtech.test";
  mcp = await connectMcp();
  await call("jorgtech_project_create", { name: "Kampanye Webinar" });
  projectId = store.findProject(await store.listProjects(), "Kampanye Webinar")!.id;
});
afterAll(async () => {
  await mcp.close();
  process.env.BLOB_READ_WRITE_TOKEN = "";
  delete process.env.SITE_URL;
  delete process.env.STORAGE_QUOTA_MB;
});

describe("upload file besar lewat URL bertanda tangan", () => {
  let uploadId = "";
  let putPath = "";

  it("jorgtech_upload_url memberi URL PUT terbatas pada satu path & tipe, plus upload_id", async () => {
    const { text, isError } = await call("jorgtech_upload_url", { proyek_id: "Kampanye Webinar", nama: "iklan webinar 9x16.mp4", ukuran: 12_000_000 });
    expect(isError, text).toBe(false);
    uploadId = /upload_id: (\S+)/.exec(text)![1];
    const url = /curl -X PUT "([^"]+)"/.exec(text)![1];
    putPath = new URL(url).pathname.replace("/presigned/put/", "");
    expect(putPath).toMatch(new RegExp(`^jorgtech/projects/${projectId}/res_[a-z0-9]+/iklan-webinar-9x16\\.mp4$`));
    expect(text).toContain('-H "x-content-type: video/mp4"');
    expect(signedTokens.at(-1)).toMatchObject({ pathname: putPath, operations: ["put"], allowedContentTypes: ["video/mp4"] });
  });

  it("menyimpan sebelum file diunggah ditolak", async () => {
    const res = await call("jorgtech_save_result", { proyek_id: projectId, judul: "Iklan", url: uploadId });
    expect(res.isError).toBe(true);
    expect(res.text).toMatch(/belum diunggah/);
  });

  it("setelah diunggah: tersimpan dengan ukuran asli, catatan QA, dan jalur MCP", async () => {
    await blob.put(putPath, Buffer.alloc(5_000_000, 1), { allowOverwrite: true, contentType: "video/mp4" });
    const { text, isError } = await call("jorgtech_save_result", {
      proyek_id: projectId,
      judul: "Iklan webinar 30 dtk 9:16",
      url: uploadId,
      agen: "Gading",
      catatan_qa: "hash_identik true, contact sheet dicek, teks terbaca",
    });
    expect(isError, text).toBe(false);
    const r = (await store.findResult(idOf(text)))!.result;
    expect(r).toMatchObject({ kind: "video", size: 5_000_000, source: "mcp", agentId: "gading", qaNotes: expect.stringContaining("hash_identik") });
  });

  it("upload_id palsu atau milik proyek lain ditolak", async () => {
    expect((await call("jorgtech_save_result", { proyek_id: projectId, judul: "x", url: uploadId.slice(0, -2) + "xx" })).isError).toBe(true);
    await call("jorgtech_project_create", { name: "Proyek Lain" });
    expect((await call("jorgtech_save_result", { proyek_id: "Proyek Lain", judul: "x", url: uploadId })).isError).toBe(true);
  });

  it("tipe file dan ukuran di luar batas ditolak", async () => {
    expect((await call("jorgtech_upload_url", { proyek_id: projectId, nama: "virus.exe" })).isError).toBe(true);
    expect((await call("jorgtech_upload_url", { proyek_id: projectId, nama: "besar.mp4", ukuran: 300 * 1024 * 1024 })).isError).toBe(true);
  });
});

describe("save_result, result_list, result_get", () => {
  let htmlId = "";

  it("nama parameter baru (proyek_id/judul/konten/tipe) dan lama (project/title/content) sama-sama berlaku", async () => {
    const baru = await call("jorgtech_save_result", { proyek_id: projectId, judul: "Landing", fileName: "landing.html", tipe: "text/html", konten: "<!doctype html><h1>Webinar</h1>", agen: "Lingga" });
    expect(baru.isError, baru.text).toBe(false);
    htmlId = idOf(baru.text);
    const lama = await call("jorgtech_save_result", { project: projectId, title: "Catatan", fileName: "catatan.md", content: "# Catatan" });
    expect(lama.isError, lama.text).toBe(false);
  });

  it("result_list: jalur, catatan QA, filter tipe, dan kuota", async () => {
    const all = JSON.parse((await call("jorgtech_result_list", { proyek_id: projectId })).text);
    expect(all.hasil.length).toBe(3);
    expect(all.kuota.terpakai_byte).toBeGreaterThan(5_000_000);
    const video = JSON.parse((await call("jorgtech_result_list", { proyek_id: projectId, tipe: "video" })).text);
    expect(video.hasil).toHaveLength(1);
    expect(video.hasil[0]).toMatchObject({ jalur: "mcp", agen: "gading", catatan_qa: expect.stringContaining("contact sheet") });
  });

  it("result_get: teks kecil langsung, video lewat URL unduh bertanda tangan", async () => {
    expect((await call("jorgtech_result_get", { id: htmlId })).text).toContain("<h1>Webinar</h1>");
    const videoId = JSON.parse((await call("jorgtech_result_list", { proyek_id: projectId, tipe: "video" })).text).hasil[0].id;
    const v = await call("jorgtech_result_get", { id: videoId });
    expect(v.text).toMatch(/Unduh \(berlaku 1 jam\): https:\/\/blob\.test\/presigned\/get\//);
    expect(signedTokens.at(-1)).toMatchObject({ operations: ["get"] });
  });

  it("publikasi HTML: URL publik tersandbox, lalu dicabut", async () => {
    const pub = await call("jorgtech_page_publish", { hasil_id: htmlId });
    expect(pub.isError, pub.text).toBe(false);
    const slug = /\/p\/([a-z0-9_]+)/.exec(pub.text)![1];
    expect(pub.text).toContain(`https://contoh.jorgtech.test/p/${slug}`);
    const res = await page(slug);
    expect(res.status).toBe(200);
    expect(await res.text()).toContain("<h1>Webinar</h1>");
    expect(res.headers.get("content-security-policy")).toMatch(/^sandbox allow-scripts/);
    expect(res.headers.get("content-security-policy")).not.toMatch(/allow-same-origin/);
    await call("jorgtech_page_unpublish", { hasil_id: htmlId });
    expect((await page(slug)).status).toBe(404);
  });

  it("hanya HTML yang bisa dipublikasikan", async () => {
    const videoId = JSON.parse((await call("jorgtech_result_list", { proyek_id: projectId, tipe: "video" })).text).hasil[0].id;
    expect((await call("jorgtech_page_publish", { hasil_id: videoId })).isError).toBe(true);
  });

  it("kuota penuh menolak simpan dan upload baru", async () => {
    process.env.STORAGE_QUOTA_MB = "4";
    const r = await call("jorgtech_save_result", { proyek_id: projectId, judul: "x", fileName: "x.md", konten: "x" });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/Kuota penyimpanan penuh/);
    expect((await call("jorgtech_upload_url", { proyek_id: projectId, nama: "b.mp4", ukuran: 1000 })).isError).toBe(true);
    delete process.env.STORAGE_QUOTA_MB;
  });
});
