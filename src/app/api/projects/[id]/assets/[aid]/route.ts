import { signedIn, unauthorized } from "@/lib/auth-guard";
import { deleteBrandAsset, projectErrorResponse, readBrandAsset } from "@/lib/project-store";

/** Isi aset brand untuk pratinjau di dashboard. CSP sandbox: SVG tidak bisa menjalankan skrip di origin situs. */
export async function GET(_request: Request, ctx: RouteContext<"/api/projects/[id]/assets/[aid]">) {
  if (!(await signedIn())) return unauthorized();
  const { id, aid } = await ctx.params;
  try {
    const found = await readBrandAsset(id, aid);
    if (!found) return Response.json({ error: "Aset tidak ditemukan." }, { status: 404 });
    return new Response(new Uint8Array(found.data), {
      headers: {
        "Content-Type": found.asset.mime,
        "Cache-Control": "private, max-age=300",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:",
        "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(found.asset.fileName)}`,
      },
    });
  } catch (error) {
    return projectErrorResponse(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/projects/[id]/assets/[aid]">) {
  if (!(await signedIn())) return unauthorized();
  const { id, aid } = await ctx.params;
  try {
    await deleteBrandAsset(id, aid);
    return Response.json({ ok: true });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
