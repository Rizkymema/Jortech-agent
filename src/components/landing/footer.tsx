import Link from "next/link";
import { Aurora } from "@/components/ui/aurora";
import { KineticText } from "@/components/ui/kinetic-text";
import { Reveal } from "@/components/ui/reveal";
import { CurrentYear } from "@/components/ui/current-year";
import { site } from "@/lib/site";

const columns = [
  {
    title: "Navigasi",
    links: [
      { label: "Beranda", href: "/" },
      { label: "Fitur", href: "/#fitur" },
      { label: "Harga", href: "/#harga" },
      { label: "FAQ", href: "/#faq" },
    ],
  },
  {
    title: "Produk",
    links: [
      { label: "Tim AI", href: "/app/tim" },
      { label: "Studio Gambar", href: "/app/studio/gambar" },
      { label: "Studio Video", href: "/app/studio/video" },
      { label: "Studio Kampanye", href: "/app/studio/kampanye" },
    ],
  },
  {
    title: "Workspace",
    links: [
      { label: "Berkas", href: "/app/berkas" },
      { label: "Integrasi & CLI", href: "/app/integrasi" },
      { label: "Alat", href: "/app/alat" },
      { label: "Langganan", href: "/app/langganan" },
    ],
  },
  {
    title: "Akun",
    links: [
      { label: "Masuk", href: "/masuk" },
      { label: "Daftar", href: "/daftar" },
      { label: "Buat workspace", href: "/app/workspace-baru" },
    ],
  },
];

export function FinalCta() {
  return (
    <section className="relative overflow-hidden pb-10 pt-32">
      <div className="absolute inset-0">
        <Aurora planet={false} className="opacity-80" />
      </div>
      <Reveal className="relative mx-auto flex max-w-[1200px] flex-col items-center px-5 text-center md:px-8">
        <KineticText
          tag="h2"
          lines={[`Masuk ke ${site.name}, masa depan agen AI`]}
          accent={["masa", "depan", "agen", "AI"]}
          className="heading-hero max-w-3xl text-white"
        />
        <p className="mt-5 max-w-md text-[16px] text-soft">
          Semua yang timmu butuhkan dalam satu workspace sederhana. Tetap fokus, tetap selaras.
        </p>
        <Link href="/daftar" className="btn-glow mt-9">
          Mulai Sekarang
        </Link>
      </Reveal>
      {/* Tulisan logo raksasa: bentuknya dari logo resmi, warnanya gradasi aurora */}
      <div aria-hidden className="animate-glow relative mx-auto mt-20 w-[92%] max-w-[1240px] select-none">
        <div
          className="aspect-[853/82] w-full"
          style={{
            background: "linear-gradient(180deg, #fff 0%, #ffd29a 30%, #ff8a1f 58%, #3b6dff 92%)",
            WebkitMaskImage: "url(/logo/wordmark.png)",
            maskImage: "url(/logo/wordmark.png)",
            WebkitMaskSize: "contain",
            maskSize: "contain",
            WebkitMaskRepeat: "no-repeat",
            maskRepeat: "no-repeat",
            WebkitMaskPosition: "center",
            maskPosition: "center",
          }}
        />
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mx-auto max-w-[1200px] px-5 pb-10 md:px-8">
      <div className="grid grid-cols-2 gap-10 border-t border-white/10 pt-12 md:grid-cols-4">
        {columns.map((col) => (
          <div key={col.title}>
            <div className="text-[14px] text-white">{col.title}</div>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((l) => (
                <li key={l.label}>
                  <Link href={l.href} className="text-[14px] text-muted transition hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="mt-12 flex flex-col justify-between gap-3 border-t border-white/10 pt-6 text-[13px] text-muted md:flex-row">
        <span>
          © <CurrentYear /> {site.name}. Hak cipta dilindungi.
        </span>
        <span>{site.tagline}</span>
      </div>
    </footer>
  );
}
