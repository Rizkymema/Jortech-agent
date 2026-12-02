import type { Project } from "@/lib/projects";
import { cn } from "@/lib/utils";

export function StatusChip({ status }: { status: Project["status"] }) {
  const tone =
    status === "Berjalan" ? "bg-emerald-400/15 text-emerald-300" : status === "Ditunda" ? "bg-amber/15 text-amber" : "bg-sky/15 text-sky";
  return <span className={cn("shrink-0 rounded-md px-2 py-0.5 text-[11.5px]", tone)}>{status}</span>;
}
