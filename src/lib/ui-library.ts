import { registryEntry } from "./skill-meta";

/**
 * Pustaka UI/UX untuk agen web & antarmuka (Naswa, Lingga, Pradipta, Arka, Byakta, Irawan, Dirga).
 * Dipilih dari daftar 21 repo desain UI (Desember 2026), hanya yang lisensinya aman dipakai komersial:
 * MIT/ISC/Apache, plus Satori & axe-core (MPL-2.0: aman sebagai dependency, jangan salin kodenya).
 * Sengaja TIDAK dimasukkan: tldraw (lisensi khusus, produksi butuh license key berbayar) dan Penpot (aplikasi, bukan pustaka).
 * Versi DIKUNCI di skills/registry.json lewat scripts/vendor-skills.mjs; agen memasang versi itu, bukan "latest".
 */

export type UiLib = {
  id: string;
  repo: string;
  name: string;
  /** Kapan dipakai (satu kalimat untuk brief). */
  use: string;
  pkg?: { npm: string };
  /** Perintah pasang dasar (versi diambil dari registry). */
  install?: string;
  note?: string;
};

export const UI_LIBS: UiLib[] = [
  { id: "tailwindcss", repo: "tailwindlabs/tailwindcss", name: "Tailwind CSS", use: "Styling langsung di markup; token warna/spasi brand sebagai variabel tema.", pkg: { npm: "tailwindcss" } },
  { id: "shadcn-ui", repo: "shadcn-ui/ui", name: "shadcn/ui", use: "Komponen siap pakai (button, dialog, form, tabel) yang disalin ke proyek sehingga sepenuhnya milik kita.", pkg: { npm: "shadcn" }, install: "npx shadcn@<versi> init lalu npx shadcn@<versi> add <komponen>" },
  { id: "radix-ui", repo: "radix-ui/primitives", name: "Radix Primitives", use: "Primitif aksesibel (dialog, dropdown, popover, tabs) tanpa gaya; dasar shadcn/ui.", pkg: { npm: "radix-ui" } },
  { id: "headless-ui", repo: "tailwindlabs/headlessui", name: "Headless UI", use: "Menu, dialog, listbox, dan tabs aksesibel tanpa gaya untuk proyek Tailwind.", pkg: { npm: "@headlessui/react" } },
  { id: "ariakit", repo: "ariakit/ariakit", name: "Ariakit", use: "Widget aksesibel yang bisa dirangkai (combobox, menu, toolbar) saat butuh kontrol penuh.", pkg: { npm: "@ariakit/react" } },
  { id: "floating-ui", repo: "floating-ui/floating-ui", name: "Floating UI", use: "Posisi tooltip/popover/dropdown yang tidak terpotong tepi layar.", pkg: { npm: "@floating-ui/react" } },
  { id: "sonner", repo: "emilkowalski/sonner", name: "Sonner", use: "Notifikasi toast yang rapi (sukses, galat, memuat).", pkg: { npm: "sonner" } },
  { id: "cmdk", repo: "dip/cmdk", name: "cmdk", use: "Menu perintah / pencarian cepat (Ctrl+K).", pkg: { npm: "cmdk" } },
  { id: "dnd-kit", repo: "clauderic/dnd-kit", name: "dnd kit", use: "Seret-lepas (kanban, urutan daftar) yang juga bisa dengan keyboard.", pkg: { npm: "@dnd-kit/core" } },
  { id: "recharts", repo: "recharts/recharts", name: "Recharts", use: "Grafik React (garis, batang, area, pai) untuk dashboard dan laporan.", pkg: { npm: "recharts" } },
  { id: "motion", repo: "motiondivision/motion", name: "Motion", use: "Animasi antarmuka (transisi halaman, hover, layout, scroll) di React/JS.", pkg: { npm: "motion" } },
  { id: "react-three-fiber", repo: "pmndrs/react-three-fiber", name: "React Three Fiber", use: "Adegan 3D three.js di React (hero 3D, konfigurator produk).", pkg: { npm: "@react-three/fiber" } },
  { id: "lucide", repo: "lucide-icons/lucide", name: "Lucide", use: "Satu set ikon garis yang konsisten.", pkg: { npm: "lucide-react" } },
  { id: "satori", repo: "vercel/satori", name: "Satori", use: "Ubah JSX jadi SVG/PNG untuk gambar OG, banner, dan kartu berbagi.", pkg: { npm: "satori" }, note: "MPL-2.0: aman dipakai sebagai dependency; jangan menyalin kode sumbernya ke proyek." },
  { id: "storybook", repo: "storybookjs/storybook", name: "Storybook", use: "Review komponen terpisah dari halaman (tiap state, tiap ukuran).", pkg: { npm: "storybook" }, install: "npx storybook@<versi> init" },
  { id: "oklch-picker", repo: "evilmartians/oklch-picker", name: "OKLCH Picker", use: "Pilih warna OKLCH dengan kontras yang tetap terbaca (oklch.com); hasilnya dipakai sebagai token warna.", note: "Alat web, tidak dipasang ke proyek." },
  { id: "axe-core", repo: "dequelabs/axe-core", name: "axe-core", use: "Cek aksesibilitas otomatis (kontras, label, ARIA) di tes atau Playwright.", pkg: { npm: "axe-core" }, note: "MPL-2.0: aman dipakai sebagai dependency; jangan menyalin kode sumbernya ke proyek." },
  { id: "playwright", repo: "microsoft/playwright", name: "Playwright", use: "Klik-uji UI di browser sungguhan (Chromium/Firefox/WebKit), screenshot per ukuran layar.", pkg: { npm: "playwright" } },
];

/** Pustaka Lottie sudah ada di pustaka motion (gh-lottie-web); dipakai ulang untuk agen web. */
export const SHARED_LIB_IDS = ["gh-lottie-web"];

export const uiSkillId = (id: string) => `gh-${id}`;

/** Petunjuk pemakaian untuk brief (skill guide). */
export function uiGuide(l: UiLib): string {
  const versi = registryEntry(uiSkillId(l.id))?.paket?.versi;
  const how = l.pkg
    ? versi
      ? `Versi terkunci ${versi}: ${(l.install ?? `npm i ${l.pkg.npm}@<versi>`).replace(/<versi>/g, versi)}.`
      : `${l.install ?? `npm i ${l.pkg.npm}`} dengan versi terkunci dari jorgtech_get_skill("${uiSkillId(l.id)}").`
    : `Info & lisensi terkunci: jorgtech_get_skill("${uiSkillId(l.id)}").`;
  return `${l.use} ${how}${l.note ? ` ${l.note}` : ""}`;
}
