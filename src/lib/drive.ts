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

/** Berkas awal: kosong. Isinya hanya berkas yang diunggah atau dibuat pengguna. */
export const NO_FILES: DriveFile[] = [];
