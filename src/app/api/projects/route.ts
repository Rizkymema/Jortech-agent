import { signedIn, unauthorized } from "@/lib/auth-guard";
import { createProject, importProjects, listProjects, projectErrorResponse, projectsEnabled, storageQuotaBytes, storageUsed } from "@/lib/project-store";
import type { Project } from "@/lib/projects";

const NO_STORE = { "Cache-Control": "no-store" };


/** Semua proyek di server. `enabled: false` berarti penyimpanan belum aktif (dashboard memakai data browser). */
export async function GET() {
  if (!(await signedIn())) return unauthorized();
  if (!projectsEnabled()) return Response.json({ enabled: false, projects: [] }, { headers: NO_STORE });
  try {
    const projects = await listProjects();
    return Response.json({ enabled: true, projects, quota: { used: storageUsed(projects), limit: storageQuotaBytes() } }, { headers: NO_STORE });
  } catch (error) {
    return projectErrorResponse(error);
  }
}

/** Buat proyek baru, atau impor proyek lama dari browser ({ import: Project[] }). */
export async function POST(request: Request) {
  if (!(await signedIn())) return unauthorized();
  try {
    const body = (await request.json()) as { name?: string; description?: string; category?: string; dueDate?: string; import?: Project[] };
    if (Array.isArray(body.import)) return Response.json({ imported: await importProjects(body.import.slice(0, 200)) });
    return Response.json({ project: await createProject({ name: body.name ?? "", description: body.description, category: body.category, dueDate: body.dueDate }) }, { status: 201 });
  } catch (error) {
    return projectErrorResponse(error);
  }
}
