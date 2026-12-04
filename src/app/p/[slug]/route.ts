import { connection } from "next/server";
import { readPublished } from "@/lib/project-store";

/**
 * Halaman HTML yang dipublikasikan dari proyek (jorgtech_page_publish). Publik, tanpa login.
 * Isi dibuat agen/AI, jadi dijalankan dalam sandbox CSP tanpa allow-same-origin: skrip halaman berjalan di origin
 * terisolasi dan tidak bisa membaca cookie atau memanggil API dashboard Jorgtech.
 */
export async function GET(_request: Request, ctx: RouteContext<"/p/[slug]">) {
  await connection();
  const { slug } = await ctx.params;
  const page = await readPublished(slug).catch(() => null);
  if (!page) {
    return new Response("<!doctype html><meta charset=utf-8><title>Tidak ditemukan</title><p>Halaman tidak ditemukan atau sudah tidak dipublikasikan.</p>", {
      status: 404,
      headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
  return new Response(page.html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": "sandbox allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "public, max-age=60",
      "X-Robots-Tag": "noindex",
    },
  });
}
