import { Suspense } from "react";
import { ProjectWorkspace } from "@/components/app/project-workspace";

export default function ProjectPage() {
  return (
    <Suspense fallback={<div className="p-8 text-[14px] text-muted">Memuat proyek...</div>}>
      <ProjectWorkspace />
    </Suspense>
  );
}
