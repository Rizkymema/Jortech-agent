import { cn } from "@/lib/utils";

export function PageContainer({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("animate-page mx-auto w-full max-w-[1240px] px-4 py-6 md:px-8 md:py-8", className)}>{children}</div>;
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        {eyebrow && <div className="mb-3">{eyebrow}</div>}
        <h2 className="text-[28px] font-normal leading-tight tracking-[-0.02em] text-white md:text-[34px]">{title}</h2>
        {description && <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function DemoNotice({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-amber/20 bg-amber/[0.06] px-4 py-3 text-[13px] leading-relaxed text-amber/90">
      <span className="mt-1 size-1.5 shrink-0 rounded-full bg-amber" />
      <div>{children}</div>
    </div>
  );
}
