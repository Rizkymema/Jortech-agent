import { get, put } from "@vercel/blob";
import { blobRef } from "./blob";

/**
 * Username + kata sandi admin dashboard (hanya di server).
 *
 * Urutan sumber:
 *   1. Tersimpan di Vercel Blob (diganti lewat halaman Akun setelah login) — butuh Blob store terhubung.
 *   2. Environment DASHBOARD_USERNAME + DASHBOARD_PASSWORD.
 *   3. Bawaan: username "admin" dengan kata sandi awal yang hanya disimpan sebagai hash di sini.
 *
 * Kata sandi tidak pernah disimpan sebagai teks: PBKDF2-SHA256 + salt acak.
 */

export type CredentialRecord = { username: string; salt: string; hash: string; iterations: number; updatedAt?: string };
export type CredentialSource = "tersimpan" | "environment" | "bawaan";

const ITERATIONS = 120_000;
const BLOB_PATH = "jorgtech/auth/credentials.json";

const DEFAULT_RECORD: CredentialRecord = {
  username: "admin",
  salt: "fD6K6whkAuwzGq49Goc5oA",
  hash: "Zz1NsPc2e1sA-4ze2P1Yai8iMG8vi9TzZ339wWPZ-Uc",
  iterations: ITERATIONS,
};

const enc = new TextEncoder();
const b64 = (bytes: ArrayBuffer | Uint8Array) => Buffer.from(bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)).toString("base64url");

async function pbkdf2(password: string, salt: string, iterations: number): Promise<string> {
  const key = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name: "PBKDF2", hash: "SHA-256", salt: Buffer.from(salt, "base64url"), iterations },
    key,
    256,
  );
  return b64(bits);
}

async function sha(text: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

async function safeEqual(a: string, b: string) {
  const [x, y] = await Promise.all([sha(a), sha(b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
}

/** Apakah penyimpanan Vercel Blob tersedia (agar kredensial bisa diganti dari dashboard)? */
export function storageReady(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || (process.env.BLOB_STORE_ID && process.env.VERCEL_OIDC_TOKEN));
}

async function readStored(): Promise<CredentialRecord | null> {
  if (!storageReady()) return null;
  try {
    const res = await get(blobRef(BLOB_PATH), { access: "private", useCache: false });
    if (!res) return null;
    const data = (await new Response(res.stream).json()) as Partial<CredentialRecord>;
    if (typeof data.username === "string" && typeof data.salt === "string" && typeof data.hash === "string" && typeof data.iterations === "number") {
      return data as CredentialRecord;
    }
  } catch (error) {
    console.error("[credentials] gagal membaca Blob", error);
  }
  return null;
}

type Current = { source: CredentialSource; username: string; check: (password: string) => Promise<boolean> };

export async function currentCredentials(): Promise<Current> {
  const stored = await readStored();
  if (stored) {
    return { source: "tersimpan", username: stored.username, check: async (p) => safeEqual(await pbkdf2(p, stored.salt, stored.iterations), stored.hash) };
  }
  const envUser = process.env.DASHBOARD_USERNAME?.trim();
  const envPass = process.env.DASHBOARD_PASSWORD;
  if (envUser && envPass) return { source: "environment", username: envUser, check: (p) => safeEqual(p, envPass) };
  return {
    source: "bawaan",
    username: DEFAULT_RECORD.username,
    check: async (p) => safeEqual(await pbkdf2(p, DEFAULT_RECORD.salt, DEFAULT_RECORD.iterations), DEFAULT_RECORD.hash),
  };
}

export async function verifyLogin(username: string, password: string): Promise<boolean> {
  const current = await currentCredentials();
  // Selalu jalankan pengecekan kata sandi agar waktu respons tidak membocorkan username yang benar.
  const [userOk, passOk] = await Promise.all([safeEqual(username.trim(), current.username), current.check(password)]);
  return userOk && passOk;
}

/** Simpan username + kata sandi baru ke Vercel Blob (privat). */
export async function saveCredentials(username: string, password: string): Promise<void> {
  const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
  const record: CredentialRecord = {
    username: username.trim(),
    salt,
    hash: await pbkdf2(password, salt, ITERATIONS),
    iterations: ITERATIONS,
    updatedAt: new Date().toISOString(),
  };
  await put(BLOB_PATH, JSON.stringify(record), {
    access: "private",
    allowOverwrite: true,
    addRandomSuffix: false,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}
