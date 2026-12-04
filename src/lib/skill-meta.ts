import registryJson from "../../skills/registry.json";

/** Metadata registry skill terkunci (tanpa akses file; aman dipakai di klien dan server). */
export type RegistryEntry = {
  nama: string;
  judul: string;
  sumber: string;
  commit: string | null;
  lisensi: string;
  boleh_komersial: "ya" | "tidak" | "cek";
  tanggal_review: string;
  status: "tersalin" | "terkunci-tautan" | "pustaka" | "sumber-web" | "tidak-ditemukan";
  file: string[];
  file_lisensi?: string[];
  url_terkunci?: string;
  paket?: { npm?: string; pip?: string; versi: string };
  catatan?: string;
};

export const REGISTRY = (registryJson as { skills: RegistryEntry[] }).skills;
export const LICENSE_LABEL = "Cek lisensi sebelum dipakai komersial.";

export function registryEntry(nama: string): RegistryEntry | undefined {
  return REGISTRY.find((e) => e.nama === nama);
}

