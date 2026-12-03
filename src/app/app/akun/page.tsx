"use client";

import { useEffect, useState } from "react";
import { Check, KeyRound, ShieldCheck } from "lucide-react";
import { PageContainer, PageHeader } from "@/components/app/page-header";
import { KEYS, NO_USER, usePersistentState, type User } from "@/lib/store";

type Status = { required: boolean; signedIn: boolean; username: string | null; source?: "tersimpan" | "environment" | "bawaan"; canChange?: boolean };

const SOURCE_TEXT: Record<NonNullable<Status["source"]>, string> = {
  bawaan: "Masih memakai username dan kata sandi awal. Segera ganti di bawah.",
  environment: "Diatur lewat Environment Variables (DASHBOARD_USERNAME/PASSWORD). Kata sandi yang disimpan di sini akan menggantikannya.",
  tersimpan: "Username dan kata sandi sudah diganti dan tersimpan aman di server.",
};

export default function AccountPage() {
  const [status, setStatus] = useState<Status | null>(null);
  const [, setUser] = usePersistentState<User | null>(KEYS.user, NO_USER);
  const [current, setCurrent] = useState("");
  const [username, setUsername] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/status", { cache: "no-store" })
      .then((r) => r.json() as Promise<Status>)
      .then((s) => {
        if (!alive) return;
        setStatus(s);
        setUsername(s.username ?? "");
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setDone(false);
    if (next.length < 10) return setError("Kata sandi baru minimal 10 karakter.");
    if (next !== confirm) return setError("Konfirmasi kata sandi tidak sama.");
    setBusy(true);
    try {
      const res = await fetch("/api/auth/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword: current, username, newPassword: next }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; username?: string };
      if (!res.ok) return setError(data.error ?? "Gagal menyimpan.");
      setDone(true);
      setCurrent("");
      setNext("");
      setConfirm("");
      setStatus((s) => (s ? { ...s, username: data.username ?? username, source: "tersimpan" } : s));
      setUser({ name: data.username ?? username, email: "Admin dashboard", provider: "email" });
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageContainer className="max-w-[760px]">
      <PageHeader eyebrow="Akun" title="Akun & keamanan" description="Username dan kata sandi untuk masuk ke dashboard." />

      {status && !status.required && (
        <div className="mt-6 rounded-2xl border border-amber/30 bg-amber/10 px-4 py-3 text-[14px] text-amber">
          Login dashboard sedang dimatikan (DASHBOARD_LOGIN=off).
        </div>
      )}

      <section className="panel mt-8 rounded-3xl p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-emerald-400/15 text-emerald-300">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <div className="text-[15px] text-white">
              Masuk sebagai <b className="font-medium">{status?.username ?? "…"}</b>
            </div>
            {status?.source && <p className="mt-1 text-[13.5px] text-muted">{SOURCE_TEXT[status.source]}</p>}
          </div>
        </div>
      </section>

      <section className="panel mt-5 rounded-3xl p-6">
        <h2 className="flex items-center gap-2 text-[17px] text-white">
          <KeyRound className="size-4 text-sky" /> Ganti username & kata sandi
        </h2>

        {status && status.canChange === false && (
          <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-[13.5px] leading-relaxed text-soft">
            <p className="text-white">Hubungkan penyimpanan dulu (sekali saja, gratis):</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5">
              <li>Buka project di Vercel → tab <b>Storage</b> → <b>Create</b> → pilih <b>Blob</b>.</li>
              <li>Hubungkan ke project ini (env <code className="text-sky">BLOB_READ_WRITE_TOKEN</code> terisi otomatis).</li>
              <li>Deploy ulang, lalu kembali ke halaman ini.</li>
            </ol>
            <p className="mt-2 text-muted">
              Alternatif: isi DASHBOARD_USERNAME dan DASHBOARD_PASSWORD di Environment Variables Vercel.
            </p>
          </div>
        )}

        <form onSubmit={submit} className="mt-5 space-y-3.5">
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-soft">Kata sandi sekarang</span>
            <input type="password" value={current} onChange={(e) => setCurrent(e.target.value)} className="input" autoComplete="current-password" required />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-[13px] text-soft">Username baru</span>
            <input value={username} onChange={(e) => setUsername(e.target.value)} className="input" autoComplete="username" required />
          </label>
          <div className="grid gap-3.5 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-soft">Kata sandi baru (min. 10)</span>
              <input type="password" value={next} onChange={(e) => setNext(e.target.value)} className="input" autoComplete="new-password" required />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-soft">Ulangi kata sandi baru</span>
              <input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className="input" autoComplete="new-password" required />
            </label>
          </div>
          {error && <p className="text-[13.5px] text-red-300">{error}</p>}
          {done && (
            <p className="flex items-center gap-1.5 text-[13.5px] text-emerald-300">
              <Check className="size-4" /> Tersimpan. Pakai username dan kata sandi baru saat masuk berikutnya.
            </p>
          )}
          <button type="submit" disabled={busy || status?.canChange === false} className="btn-glow">
            {busy ? "Menyimpan..." : "Simpan"}
          </button>
        </form>
      </section>
    </PageContainer>
  );
}
