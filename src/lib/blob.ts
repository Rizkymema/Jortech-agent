/**
 * Alamat baca Vercel Blob privat. Di produksi cukup pathname (SDK menyusun URL store-nya).
 * Bila VERCEL_BLOB_API_URL diisi (emulator Blob lokal untuk pengujian), pakai URL lengkap di emulator itu.
 */
export function blobRef(pathname: string): string {
  const override = process.env.VERCEL_BLOB_API_URL?.trim();
  return override ? `${override.replace(/\/$/, "")}/${pathname}` : pathname;
}
