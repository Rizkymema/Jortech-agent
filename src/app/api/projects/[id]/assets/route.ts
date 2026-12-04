import { signedIn, unauthorized } from "@/lib/auth-guard";
import { addBrandAsset, projectErrorResponse } from "@/lib/project-store";

/** Unggah aset brand (font/logo/gambar, maks 2 MB) dari dashboard. */
export async function POST(request: Request, ctx: RouteContext<"/api/projects/[id]/assets">) {
  if (!(await signedIn())) return unauthorized();
  const { id } = await ctx.params;
  try {
    const body = (await request.json()) as { nama?: string; tipe?: "font" | "logo" | "gambar"; fileName?: string; contentBase64?: string; mimeType?: string };
    const { asset, project } = await addBrandAsset(id, {
      nama: body.nama ?? "",
      tipe: body.tipe ?? "gambar",
      fileName: body.fileName ?? "aset",
      contentBase64: body.contentBase64 ?? "",
      mimeType: body.mimeType,
    });
    return Response.json({ asset, project }, { status: 201 });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
