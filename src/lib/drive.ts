export type DriveKind = "dokumen" | "gambar" | "video" | "audio" | "lainnya";

export type DriveFile = {
  id: string;
  name: string;
  size: number;
  kind: DriveKind;
  mime: string;
  createdAt: string;
  preview?: string;
  projectId?: string;
};

/** Isi awal Berkas supaya halaman tidak kosong saat pertama dibuka. */
export const SEED_FILES: DriveFile[] = [
  { id: "seed1", name: "Katalog produk 2026.pdf", size: 2_400_000, kind: "dokumen", mime: "application/pdf", createdAt: "2026-11-20T09:00:00Z", projectId: "proj_sambal" },
  { id: "seed2", name: "Laporan penjualan Oktober.xlsx", size: 184_000, kind: "dokumen", mime: "application/vnd.ms-excel", createdAt: "2026-11-02T09:00:00Z" },
  { id: "seed3", name: "Foto produk - hero.jpg", size: 1_250_000, kind: "gambar", mime: "image/jpeg", createdAt: "2026-11-18T09:00:00Z", projectId: "proj_sambal" },
  { id: "seed4", name: "Iklan reels v2.mp4", size: 48_300_000, kind: "video", mime: "video/mp4", createdAt: "2026-11-15T09:00:00Z" },
  { id: "seed5", name: "Jingle brand.mp3", size: 3_900_000, kind: "audio", mime: "audio/mpeg", createdAt: "2026-10-28T09:00:00Z" },
  { id: "seed6", name: "SOP packing.docx", size: 92_000, kind: "dokumen", mime: "application/msword", createdAt: "2026-10-21T09:00:00Z" },
];
