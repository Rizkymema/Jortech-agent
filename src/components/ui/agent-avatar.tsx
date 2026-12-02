import Image from "next/image";
import { cn } from "@/lib/utils";

// Bulat dan ringkas (ala Claude): bingkai tipis, tanpa cahaya warna.
const SIZES = {
  sm: { cls: "size-8 text-xs", px: 32 },
  md: { cls: "size-10 text-sm", px: 40 },
  lg: { cls: "size-12 text-base", px: 48 },
  xl: { cls: "size-20 text-2xl", px: 80 },
};

export function AgentAvatar({
  name,
  colors,
  src,
  size = "md",
  className,
  live,
}: {
  name: string;
  colors: [string, string];
  src?: string;
  size?: keyof typeof SIZES;
  className?: string;
  /** Tampilkan titik hijau berdenyut: agen sedang aktif bekerja. */
  live?: boolean;
}) {
  const s = SIZES[size];
  const avatar = (
    <div
      className={cn(
        "relative grid shrink-0 place-items-center overflow-hidden rounded-full border border-white/10 font-medium text-white",
        s.cls,
        className,
      )}
      style={{
        background: `radial-gradient(circle at 28% 22%, rgb(255 255 255 / 0.45), transparent 38%), linear-gradient(135deg, ${colors[0]}, ${colors[1]})`,
        backgroundClip: "padding-box",
      }}
      aria-hidden
    >
      <span className="drop-shadow-[0_1px_2px_rgb(0_0_0/0.4)]">{name.slice(0, 1)}</span>
      {src && <Image src={src} alt="" fill sizes={`${s.px * 2}px`} className="object-cover" />}
    </div>
  );

  if (!live) return avatar;

  return (
    <span className="relative inline-grid shrink-0">
      {avatar}
      <span aria-hidden className="absolute bottom-0 right-0 flex size-3">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex size-3 rounded-full bg-emerald-400 ring-2 ring-[#05070b]" />
      </span>
    </span>
  );
}
