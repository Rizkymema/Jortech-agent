import type { LucideIcon } from "lucide-react";
import { KineticText } from "./kinetic-text";
import { Reveal } from "./reveal";

export function SectionHeader({
  icon: Icon,
  label,
  title,
  description,
}: {
  icon: LucideIcon;
  label: string;
  title: React.ReactNode;
  description: string;
}) {
  return (
    <Reveal>
      <div className="section-label">
        <Icon className="size-4" strokeWidth={1.5} />
        {label}
      </div>
      <div className="mt-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        {typeof title === "string" ? (
          <KineticText tag="h2" lines={[title]} delay={250} className="heading-xl max-w-2xl text-white" />
        ) : (
          <h2 className="heading-xl max-w-2xl text-white">{title}</h2>
        )}
        <p className="max-w-xs text-[15px] leading-relaxed text-muted">{description}</p>
      </div>
    </Reveal>
  );
}
