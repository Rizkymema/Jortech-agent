import { signedIn, unauthorized } from "@/lib/auth-guard";
import { projectErrorResponse, publishResult, unpublishResult } from "@/lib/project-store";

/** Publikasikan hasil HTML ke /p/<slug>. */
export async function POST(_request: Request, ctx: RouteContext<"/api/projects/[id]/results/[rid]/publish">) {
  if (!(await signedIn())) return unauthorized();
  const { rid } = await ctx.params;
  try {
    const { result } = await publishResult(rid);
    return Response.json({ result });
  } catch (error) {
    return projectErrorResponse(error);
  }
}

/** Cabut publikasi. */
export async function DELETE(_request: Request, ctx: RouteContext<"/api/projects/[id]/results/[rid]/publish">) {
  if (!(await signedIn())) return unauthorized();
  const { rid } = await ctx.params;
  try {
    return Response.json({ result: await unpublishResult(rid) });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
