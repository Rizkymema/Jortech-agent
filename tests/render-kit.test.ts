import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectMcp, HEADER_RE } from "./helpers";
import { agents } from "@/lib/data";
import { buildJobDesk, isVideoAgent } from "@/lib/jobdesk";
import { RENDER_CONTRACT, RENDER_SCRIPT, RENDER_TEMPLATE } from "@/lib/render-kit";

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
beforeAll(async () => {
  mcp = await connectMcp();
});
afterAll(async () => {
  await mcp.close();
});

describe("kontrak render di brief agen video", () => {
  const video = agents.filter(isVideoAgent);

  it("semua agen video (kategori Video atau peran menyebut video) memuat kontrak + skrip render", () => {
    expect(video.length).toBeGreaterThanOrEqual(15);
    expect(video.map((a) => a.id)).toEqual(expect.arrayContaining(["gading", "mahesa", "galuh", "bhumi", "wibawa"]));
    for (const a of video) {
      const desk = buildJobDesk(a.id)!;
      expect(desk, a.id).toContain("window.renderFrame(t)");
      expect(desk, a.id).toContain("Server Jorgtech **tidak merender**");
      expect(desk, a.id).toContain(RENDER_SCRIPT.slice(0, 200));
    }
  });

  it("agen non-video tidak dibebani kontrak render", () => {
    for (const a of agents.filter((x) => !isVideoAgent(x))) expect(buildJobDesk(a.id), a.id).not.toContain("Kontrak render Jorgtech");
  });
});

describe("jorgtech_render_kit", () => {
  const call = async (args: Record<string, unknown>) => {
    const res = (await mcp.client.callTool({ name: "jorgtech_render_kit", arguments: args })) as { content: { text: string }[]; isError?: boolean };
    expect(HEADER_RE.test(res.content[0].text)).toBe(true);
    return res.content[0].text;
  };

  it("mengembalikan kontrak, skrip, dan template, 0 kredit", async () => {
    const text = await call({});
    expect(text).toContain("biaya_jorgtech: 0");
    expect(text).toContain(RENDER_CONTRACT.slice(0, 80));
    expect(text).toContain("```js\n#!/usr/bin/env node");
    expect(text).toContain("<canvas id=\"c\" width=\"1080\" height=\"1920\">");
  });

  it("bisa diminta per bagian", async () => {
    const skrip = await call({ bagian: "skrip" });
    expect(skrip).toContain("render.mjs");
    expect(skrip).not.toContain("template-9x16.html");
  });
});

describe("skrip & template render", () => {
  it("render.mjs valid secara sintaks dan memenuhi spesifikasi", () => {
    const dir = mkdtempSync(path.join(tmpdir(), "jt-render-"));
    const file = path.join(dir, "render.mjs");
    writeFileSync(file, RENDER_SCRIPT);
    expect(spawnSync(process.execPath, ["--check", file]).status).toBe(0);
    for (const must of ["?render", "window.ready", "toDataURL(\"image/jpeg\", 0.95)", "image2pipe", "libx264", "yuv420p", "+faststart", "anullsrc", "tile=6x", "route.abort()", "pageerror"]) {
      expect(RENDER_SCRIPT, must).toContain(must);
    }
  });

  it("template mematuhi kontrak: renderFrame, ready, VIDEO, tanpa jaringan, tanpa Math.random/Date.now, tidak autoplay saat ?render", () => {
    expect(RENDER_TEMPLATE).toMatch(/window\.renderFrame\s*=/);
    expect(RENDER_TEMPLATE).toMatch(/window\.ready\s*=/);
    expect(RENDER_TEMPLATE).toMatch(/window\.VIDEO\s*=\s*\{ durasi: 30, fps: 30, lebar: 1080, tinggi: 1920 \}/);
    expect(RENDER_TEMPLATE).not.toMatch(/https?:\/\//);
    expect(RENDER_TEMPLATE).not.toMatch(/Math\.random|Date\.now/);
    expect(RENDER_TEMPLATE).toContain('location.search.includes("render")');
  });

  // Uji render sungguhan (butuh Playwright + Chromium + ffmpeg): set RENDER_E2E_DIR ke folder yang punya node_modules/playwright.
  it.runIf(Boolean(process.env.RENDER_E2E_DIR))("render sungguhan: MP4 H.264 yuv420p 9:16 dengan hash identik dan contact sheet", () => {
    const dir = process.env.RENDER_E2E_DIR!;
    writeFileSync(path.join(dir, "render.mjs"), RENDER_SCRIPT);
    writeFileSync(path.join(dir, "uji.html"), RENDER_TEMPLATE);
    const run = spawnSync(process.execPath, ["render.mjs", "uji.html", "uji.mp4", "--durasi", "3"], { cwd: dir, encoding: "utf8", timeout: 300_000 });
    expect(run.status, run.stderr).toBe(0);
    const summary = JSON.parse(run.stdout.slice(run.stdout.indexOf("{")));
    expect(summary).toMatchObject({ ok: true, hash_identik: true, frame: 90, lebar: 1080, tinggi: 1920, jaringan_diblokir: 0 });
    const info = spawnSync("ffmpeg", ["-hide_banner", "-i", path.join(dir, "uji.mp4")], { encoding: "utf8" }).stderr;
    expect(info).toMatch(/Video: h264.*yuv420p.*1080x1920/);
    expect(info).toMatch(/Audio: aac/);
    expect(readFileSync(path.join(dir, "uji-sheet.jpg")).length).toBeGreaterThan(1000);
  }, 300_000);
});
