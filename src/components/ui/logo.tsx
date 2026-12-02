import Image from "next/image";
import Link from "next/link";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Logo resmi Jorg Tech: lambang bingkai + tulisan stensil (aset di public/logo). */
export function Logo({ className, href = "/", priority }: { className?: string; href?: string; priority?: boolean }) {
  return (
    <Link
      href={href}
      aria-label={`${site.name} beranda`}
      className={cn("group inline-flex items-center gap-3 text-white", className)}
    >
      <LogoMark
        priority={priority}
        className="size-8 transition duration-500 ease-out group-hover:scale-110 group-hover:drop-shadow-[0_0_14px_rgb(255_255_255/0.55)]"
      />
      <Wordmark className="h-[15px] transition duration-500 group-hover:drop-shadow-[0_0_10px_rgb(255_255_255/0.4)]" />
    </Link>
  );
}

/** Lambang saja (bingkai persegi + huruf A). Ukuran diatur lewat className, mis. `size-8`. */
export function LogoMark({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/logo/mark.png"
      alt=""
      width={533}
      height={533}
      priority={priority}
      aria-hidden
      className={cn("shrink-0 object-contain", className)}
    />
  );
}

/** Tulisan JORG TECH saja. Tinggi diatur lewat className, mis. `h-4`. */
export function Wordmark({ className, alt = "" }: { className?: string; alt?: string }) {
  return (
    <Image
      src="/logo/wordmark.png"
      alt={alt}
      width={853}
      height={82}
      className={cn("w-auto shrink-0 object-contain", className)}
    />
  );
}
