import { signedIn, unauthorized } from "@/lib/auth-guard";
import { createTasks, projectErrorResponse } from "@/lib/project-store";

/** Tambah tugas ke papan proyek dari dashboard. */
export async function POST(request: Request, ctx: RouteContext<"/api/projects/[id]/tasks">) {
  if (!(await signedIn())) return unauthorized();
  const { id } = await ctx.params;
  const body = (await request.json().catch(() => ({}))) as { title?: string; agentId?: string; brief?: string };
  try {
    const { project, tasks } = await createTasks(id, [{ title: body.title ?? "", agentId: body.agentId || undefined, brief: body.brief }], "situs");
    return Response.json({ project, task: tasks[0] });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
