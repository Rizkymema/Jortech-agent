import { signedIn, unauthorized } from "@/lib/auth-guard";
import { deleteProject, saveProject, projectErrorResponse } from "@/lib/project-store";
import type { Project } from "@/lib/projects";

/** Simpan perubahan satu proyek (tugas, tim, status, dll.). */
export async function PUT(request: Request, ctx: RouteContext<"/api/projects/[id]">) {
  if (!(await signedIn())) return unauthorized();
  const { id } = await ctx.params;
  try {
    const body = (await request.json()) as Project;
    if (!body || body.id !== id || typeof body.name !== "string") return Response.json({ error: "Data proyek tidak valid." }, { status: 400 });
    return Response.json({ project: await saveProject(body) });
  } catch (error) {
    return projectErrorResponse(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/projects/[id]">) {
  if (!(await signedIn())) return unauthorized();
  const { id } = await ctx.params;
  try {
    await deleteProject(id);
    return Response.json({ ok: true });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
