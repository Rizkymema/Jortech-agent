import { signedIn, unauthorized } from "@/lib/auth-guard";
import { deleteTask, projectErrorResponse, updateTask, type TaskChange } from "@/lib/project-store";

/** Pindahkan/ubah tugas (status, catatan, agen). */
export async function PATCH(request: Request, ctx: RouteContext<"/api/projects/[id]/tasks/[tid]">) {
  if (!(await signedIn())) return unauthorized();
  const { id, tid } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as TaskChange;
  try {
    const { project, task } = await updateTask(tid, { status: body.status, note: body.note, title: body.title, agentId: body.agentId }, id);
    return Response.json({ project, task });
  } catch (error) {
    return projectErrorResponse(error);
  }
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/projects/[id]/tasks/[tid]">) {
  if (!(await signedIn())) return unauthorized();
  const { id, tid } = await ctx.params;
  try {
    return Response.json({ project: await deleteTask(id, tid) });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
