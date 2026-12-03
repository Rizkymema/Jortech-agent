import { signedIn, unauthorized } from "@/lib/auth-guard";
import { saveResult, projectErrorResponse } from "@/lib/project-store";

/** Simpan hasil dari situs (mis. halaman HTML atau dokumen dari chat agen) ke folder proyek. */
export async function POST(request: Request, ctx: RouteContext<"/api/projects/[id]/results">) {
  if (!(await signedIn())) return unauthorized();
  const { id } = await ctx.params;
  try {
    const body = (await request.json()) as { title?: string; fileName?: string; content?: string; contentBase64?: string; mimeType?: string; agentId?: string; summary?: string };
    const { result, project } = await saveResult({
      project: id,
      title: body.title ?? "",
      fileName: body.fileName ?? "hasil.md",
      content: body.content,
      contentBase64: body.contentBase64,
      mimeType: body.mimeType,
      agentId: body.agentId,
      summary: body.summary,
      source: "situs",
    });
    return Response.json({ result, project }, { status: 201 });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
