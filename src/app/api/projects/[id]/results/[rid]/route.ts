import { signedIn, unauthorized } from "@/lib/auth-guard";
import { deleteResult, readResult, projectErrorResponse } from "@/lib/project-store";

/** Isi file hasil. ?download untuk mengunduh; tanpa itu untuk pratinjau (HTML dikirim sebagai teks agar tidak dijalankan di origin situs). */
export async function GET(request: Request, ctx: RouteContext<"/api/projects/[id]/results/[rid]">) {
  if (!(await signedIn())) return unauthorized();
  const { id, rid } = await ctx.params;
  try {
    const file = await readResult(id, rid);
    if (!file) return Response.json({ error: "Hasil tidak ditemukan." }, { status: 404 });
    const download = new URL(request.url).searchParams.has("download");
    const isHtml = /text\/html|image\/svg/.test(file.result.mime);
    const headers: Record<string, string> = {
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Type": isHtml && !download ? "text/plain; charset=utf-8" : file.result.mime,
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename*=UTF-8''${encodeURIComponent(file.result.fileName)}`,
    };
    return new Response(file.stream, { headers });
  } catch (error) {
    return projectErrorResponse(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/projects/[id]/results/[rid]">) {
  if (!(await signedIn())) return unauthorized();
  const { id, rid } = await ctx.params;
  try {
    await deleteResult(id, rid);
    return Response.json({ ok: true });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
