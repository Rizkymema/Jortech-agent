/**
 * Kit render Jorgtech: video dirender di KOMPUTER PENGGUNA (laptop yang memakai MCP), bukan di server Jorgtech.
 * Server hanya membagikan kontrak, skrip referensi, dan template; tidak ada biaya Jorgtech.
 *
 * Skrip dan template ditulis sebagai String.raw tanpa backtick/"${" agar bisa disajikan apa adanya.
 */

export const RENDER_KIT_VERSION = "1.0.0";

export const RENDER_CONTRACT = `## Kontrak render Jorgtech (HTML → MP4)

1. **Satu file HTML mandiri, tanpa request jaringan.** Font dan gambar disematkan sebagai \`data:\` URI (atau aset proyek yang sudah di-inline). Request http/https akan diblokir dan membuat render GAGAL.
2. **\`window.renderFrame(t)\`** — t dalam detik. Frame hanya bergantung pada t (deterministik). Angka acak hanya boleh dari generator dengan seed tetap; jangan pakai Math.random(), Date.now(), atau waktu nyata.
3. **\`window.ready\`** — Promise yang selesai saat font/aset siap.
4. **Opsional \`window.VIDEO = { durasi, fps, lebar, tinggi }\`** — default render memakai nilai ini.
5. **Gambar di satu \`<canvas>\`** seukuran video (mis. 1080×1920 untuk 9:16). Perender mengambil \`canvas.toDataURL('image/jpeg', 0.95)\` per frame.
6. **Diputar otomatis bila dibuka biasa**; bila URL berisi \`?render\`, halaman TIDAK memutar sendiri (perender yang memanggil renderFrame).
7. **Tidak boleh ada error JavaScript** (pageerror = gagal).

QA otomatis perender: frame yang sama dirender dua kali harus identik (hash sama); contact sheet 1 frame/detik dibuat untuk diperiksa.`;

export const RENDER_STEPS = `## Cara render di komputer pengguna

1. Pastikan ada **Node.js 18+**, **ffmpeg** di PATH, dan **Playwright + Chromium**:
   \`npm i -D playwright && npx playwright install chromium\`
2. Simpan skrip di bawah sebagai \`render.mjs\` di folder kerja.
3. Jalankan: \`node render.mjs iklan.html iklan.mp4\` (opsi: \`--fps 30 --durasi 30 --lebar 1080 --tinggi 1920 --audio musik.mp3 --sheet iklan-sheet.jpg\`).
4. Periksa **contact sheet** (1 frame per detik) dan ringkasan JSON di akhir (hash_identik harus true).
5. Simpan ke proyek Jorgtech: minta URL dengan \`jorgtech_upload_url\` (nama .mp4, tipe video/mp4), unggah MP4 dengan perintah curl yang diberikan, lalu \`jorgtech_save_result\` dengan \`url\` = upload_id dan \`catatan_qa\` (ringkasan JSON + hasil cek contact sheet). Contact sheet (.jpg) disimpan juga sebagai hasil terpisah.`;

export const RENDER_SCRIPT = String.raw`#!/usr/bin/env node
// Jorgtech render kit v1.0.0: render HTML (kontrak Jorgtech) menjadi MP4 di komputer sendiri.
// Pakai: node render.mjs <input.html> <output.mp4> [--fps 30] [--durasi 30] [--lebar 1080] [--tinggi 1920] [--audio file] [--sheet file.jpg]
// Butuh: Node 18+, ffmpeg di PATH, Playwright: npm i -D playwright && npx playwright install chromium
import { spawn, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { once } from "node:events";
import { existsSync, statSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

class RenderFail extends Error {}
function fail(msg) {
  throw new RenderFail(msg);
}
function arg(name, fallback) {
  const i = process.argv.indexOf("--" + name);
  return i > 0 ? process.argv[i + 1] : fallback;
}

async function main() {
const input = process.argv[2];
const output = process.argv[3];
if (!input || !output || input.startsWith("--") || output.startsWith("--")) {
  console.error("Pakai: node render.mjs <input.html> <output.mp4> [--fps 30] [--durasi 30] [--lebar 1080] [--tinggi 1920] [--audio file] [--sheet file.jpg]");
  process.exit(2);
}
if (!existsSync(input)) fail("file tidak ditemukan: " + input);
if (statSync(input).size > 5 * 1024 * 1024) fail("HTML lebih dari 5 MB.");
if (spawnSync("ffmpeg", ["-version"]).status !== 0) fail("ffmpeg tidak ditemukan di PATH.");

let chromium;
try {
  ({ chromium } = await import("playwright"));
} catch {
  fail("Playwright belum terpasang. Jalankan: npm i -D playwright && npx playwright install chromium");
}

const browser = await chromium.launch();
const errors = [];
const blocked = [];
try {
  const context = await browser.newContext({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 1 });
  // Kontrak: tanpa request jaringan. Semua selain file:, data:, blob: diblokir dan dicatat.
  await context.route("**/*", (route) => {
    const u = route.request().url();
    if (u.startsWith("file:") || u.startsWith("data:") || u.startsWith("blob:")) return route.continue();
    blocked.push(u);
    return route.abort();
  });
  const page = await context.newPage();
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(pathToFileURL(path.resolve(input)).href + "?render", { waitUntil: "load" });

  const meta = await page.evaluate(() => ({
    hasRender: typeof window.renderFrame === "function",
    video: window.VIDEO || null,
  }));
  if (!meta.hasRender) fail("window.renderFrame(t) tidak ada.");
  const v = meta.video || {};
  const fps = Number(arg("fps", v.fps || 30));
  const durasi = Number(arg("durasi", v.durasi || 10));
  const lebar = Number(arg("lebar", v.lebar || 1080));
  const tinggi = Number(arg("tinggi", v.tinggi || 1920));
  if (![24, 25, 30, 50, 60].includes(fps)) fail("fps harus 24/25/30/50/60.");
  if (!(durasi > 0 && durasi <= 600)) fail("durasi harus 0-600 detik.");
  if (lebar % 2 || tinggi % 2) fail("lebar dan tinggi harus genap.");
  await page.setViewportSize({ width: lebar, height: tinggi });

  await Promise.race([
    page.evaluate(() => Promise.resolve(window.ready)),
    new Promise((_, rej) => setTimeout(() => rej(new Error("window.ready tidak selesai dalam 30 detik")), 30000)),
  ]);
  if (blocked.length) fail("halaman meminta jaringan (dilarang kontrak): " + blocked.slice(0, 5).join(", "));

  async function capture(t) {
    let data;
    try {
      data = await page.evaluate(async (tt) => {
        await window.renderFrame(tt);
        const c = document.querySelector("canvas");
        return c ? c.toDataURL("image/jpeg", 0.95) : null;
      }, t);
    } catch (e) {
      fail("error JavaScript di renderFrame(" + t.toFixed(3) + "): " + String((e && e.message) || e).split(String.fromCharCode(10))[0]);
    }
    if (data) return Buffer.from(data.slice(data.indexOf(",") + 1), "base64");
    return page.screenshot({ type: "jpeg", quality: 95 });
  }
  const hash = (b) => createHash("sha256").update(b).digest("hex");

  const total = Math.round(durasi * fps);
  const mid = Math.floor(total / 2) / fps;
  const hashA = hash(await capture(mid));

  const audio = arg("audio", null);
  const ffArgs = ["-y", "-hide_banner", "-loglevel", "error", "-f", "image2pipe", "-framerate", String(fps), "-c:v", "mjpeg", "-i", "-"];
  if (audio) ffArgs.push("-i", audio);
  else ffArgs.push("-f", "lavfi", "-i", "anullsrc=channel_layout=stereo:sample_rate=48000");
  ffArgs.push(
    "-map", "0:v", "-map", "1:a",
    "-vf", "scale=" + lebar + ":" + tinggi + ":flags=lanczos:out_range=tv,format=yuv420p", "-color_range", "tv",
    "-c:v", "libx264", "-preset", "medium", "-crf", "18", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "192k", "-t", String(durasi), "-movflags", "+faststart",
    output,
  );
  const ff = spawn("ffmpeg", ffArgs, { stdio: ["pipe", "inherit", "inherit"] });
  const ffDone = once(ff, "close");

  let lastPct = -1;
  for (let i = 0; i < total; i++) {
    if (errors.length) break;
    const buf = await capture(i / fps);
    if (!ff.stdin.write(buf)) await once(ff.stdin, "drain");
    const pct = Math.floor((i / total) * 10) * 10;
    if (pct !== lastPct) {
      lastPct = pct;
      console.log("render " + pct + "% (" + i + "/" + total + " frame)");
    }
  }
  ff.stdin.end();
  const [code] = await ffDone;
  if (errors.length) fail("error JavaScript di halaman: " + errors.slice(0, 3).join(" | "));
  if (code !== 0) fail("ffmpeg keluar dengan kode " + code);
  if (blocked.length) fail("halaman meminta jaringan saat render: " + blocked.slice(0, 5).join(", "));

  const hashB = hash(await capture(mid));
  const deterministic = hashA === hashB;

  const sheet = arg("sheet", output.replace(/\.mp4$/i, "") + "-sheet.jpg");
  const rows = Math.max(1, Math.ceil(durasi / 6));
  const sheetRun = spawnSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", "-i", output, "-vf", "fps=1,scale=216:-1,tile=6x" + rows, "-frames:v", "1", sheet]);

  const summary = {
    ok: deterministic,
    output,
    durasi,
    fps,
    frame: total,
    lebar,
    tinggi,
    ukuran_byte: statSync(output).size,
    hash_identik: deterministic,
    contact_sheet: sheetRun.status === 0 ? sheet : null,
    jaringan_diblokir: blocked.length,
  };
  console.log(JSON.stringify(summary, null, 2));
  if (!deterministic) fail("frame t=" + mid + " berbeda saat dirender dua kali (tidak deterministik: cek Math.random/Date.now).");
} finally {
  await browser.close();
}
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error("GAGAL: " + (e instanceof RenderFail ? e.message : String((e && e.stack) || e)));
    process.exit(1);
  },
);
`;

/** Template HTML 9:16 yang memenuhi kontrak (titik awal untuk agen video). */
export const RENDER_TEMPLATE = String.raw`<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Template video Jorgtech 9:16</title>
<style>html,body{margin:0;height:100%;background:#000;display:grid;place-items:center}canvas{max-height:100vh;max-width:100vw}</style>
</head>
<body>
<canvas id="c" width="1080" height="1920"></canvas>
<script>
// Kontrak render Jorgtech: renderFrame(t) deterministik, ready, VIDEO, tanpa jaringan, ?render = tidak autoplay.
window.VIDEO = { durasi: 30, fps: 30, lebar: 1080, tinggi: 1920 };
const c = document.getElementById("c");
const g = c.getContext("2d");
function rng(seed) { return function () { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; }; }
const rand = rng(42);
const dots = Array.from({ length: 60 }, () => ({ x: rand(), y: rand(), r: 4 + rand() * 10, s: 0.2 + rand() }));
const ease = (x) => 1 - Math.pow(1 - Math.min(Math.max(x, 0), 1), 3);
const scenes = [
  { from: 0, to: 10, title: "Webinar AI", sub: "Untuk pemilik bisnis" },
  { from: 10, to: 20, title: "Praktik langsung", sub: "Bawa kasus bisnismu" },
  { from: 20, to: 30, title: "Daftar sekarang", sub: "Kursi terbatas" },
];
window.renderFrame = function (t) {
  g.fillStyle = "#0b0f1a";
  g.fillRect(0, 0, 1080, 1920);
  for (const d of dots) {
    const y = ((d.y + t * 0.02 * d.s) % 1) * 1920;
    g.fillStyle = "rgba(125,164,255,0.35)";
    g.beginPath();
    g.arc(d.x * 1080, y, d.r, 0, Math.PI * 2);
    g.fill();
  }
  const sc = scenes.find((s) => t >= s.from && t < s.to) || scenes[scenes.length - 1];
  const k = ease((t - sc.from) / 0.8);
  g.save();
  g.globalAlpha = k;
  g.translate(0, (1 - k) * 80);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.font = "bold 120px Arial, sans-serif";
  g.fillText(sc.title, 540, 900);
  g.fillStyle = "#ff8a1f";
  g.font = "56px Arial, sans-serif";
  g.fillText(sc.sub, 540, 1010);
  g.restore();
  g.fillStyle = "#ff8a1f";
  g.fillRect(0, 1900, 1080 * (t / window.VIDEO.durasi), 20);
};
window.ready = (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => window.renderFrame(0));
if (!location.search.includes("render")) {
  const start = performance.now();
  (function loop(now) {
    const t = ((now - start) / 1000) % window.VIDEO.durasi;
    window.renderFrame(t);
    requestAnimationFrame(loop);
  })(start);
}
</script>
</body>
</html>
`;

/** Teks lengkap untuk tool jorgtech_render_kit. */
export function renderKitText(bagian?: "kontrak" | "skrip" | "template"): string {
  const parts: string[] = [`# Kit render Jorgtech v${RENDER_KIT_VERSION} (render di komputer pengguna, 0 kredit Jorgtech)`];
  if (!bagian || bagian === "kontrak") parts.push(RENDER_CONTRACT, RENDER_STEPS);
  if (!bagian || bagian === "skrip") parts.push("## render.mjs\n\n```js\n" + RENDER_SCRIPT + "```");
  if (!bagian || bagian === "template") parts.push("## template-9x16.html\n\n```html\n" + RENDER_TEMPLATE + "```");
  return parts.join("\n\n");
}
