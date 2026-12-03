/**
 * Pembatas laju sederhana (jendela bergulir) di memori proses.
 *
 * Catatan: di hosting serverless (mis. Vercel) tiap instance punya memori sendiri, jadi batas ini
 * bersifat "upaya terbaik" untuk meredam lonjakan. Untuk perlindungan ketat, pasang batas belanja
 * di console.anthropic.com dan/atau pakai penyimpanan bersama (Redis/KV).
 */
const hits = new Map<string, number[]>();

export function rateLimit(key: string, limit: number, windowMs = 60_000): { ok: boolean; retryAfter: number } {
  const now = Date.now();
  const recent = (hits.get(key) ?? []).filter((t) => now - t < windowMs);

  if (recent.length >= limit) {
    hits.set(key, recent);
    return { ok: false, retryAfter: Math.max(1, Math.ceil((windowMs - (now - recent[0])) / 1000)) };
  }

  recent.push(now);
  hits.set(key, recent);

  // Bersihkan kunci lama agar Map tidak membengkak.
  if (hits.size > 5000) {
    for (const [k, times] of hits) {
      if (!times.some((t) => now - t < windowMs)) hits.delete(k);
    }
  }
  return { ok: true, retryAfter: 0 };
}

/** IP klien dari header proxy (Vercel mengisi x-forwarded-for dengan IP asli). */
export function clientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}
