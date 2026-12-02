"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Aurora } from "@/components/ui/aurora";
import { Logo, LogoMark } from "@/components/ui/logo";
import { KEYS, NO_USER, usePersistentState, type User } from "@/lib/store";

export function AuthForm({ mode }: { mode: "masuk" | "daftar" }) {
  const router = useRouter();
  const [, setUser] = usePersistentState<User | null>(KEYS.user, NO_USER);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const isSignup = mode === "daftar";

  function finish(user: User) {
    setLoading(true);
    setUser(user);
    router.push("/app");
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (isSignup && name.trim().length < 2) return setError("Isi nama lengkapmu.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Format email belum benar.");
    if (password.length < 8) return setError("Kata sandi minimal 8 karakter.");
    const fallbackName = email.split("@")[0].replace(/[._-]+/g, " ");
    finish({ name: (isSignup ? name : fallbackName).trim() || "Pengguna", email: email.trim(), provider: "email" });
  }

  return (
    <div className="relative grid min-h-dvh place-items-center overflow-hidden px-4 py-16">
      <div className="absolute inset-0">
        <Aurora />
      </div>
      <div className="absolute left-5 top-5 md:left-8">
        <Logo />
      </div>

      <div className="glass relative w-full max-w-[420px] animate-fade-up rounded-3xl p-7 shadow-[0_40px_120px_-30px_rgb(0_0_0/0.9)] md:p-8">
        <div className="orb mx-auto grid size-16 place-items-center">
          <LogoMark className="size-8" />
        </div>
        <h1 className="mt-5 text-center text-[24px] font-normal tracking-[-0.01em] text-white">
          {isSignup ? "Buat akun baru" : "Selamat datang kembali"}
        </h1>
        <p className="mt-1.5 text-center text-[14px] text-muted">
          {isSignup ? "Mulai bangun tim agen AI-mu dalam 5 menit." : "Masuk untuk lanjut ke workspace-mu."}
        </p>

        <button
          type="button"
          onClick={() => finish({ name: "Pengguna Google", email: "pengguna@gmail.com", provider: "google" })}
          className="btn-light mt-7 w-full"
        >
          <GoogleIcon /> Lanjut dengan Google
        </button>

        <div className="my-6 flex items-center gap-3 text-[12px] text-muted">
          <span className="hairline flex-1" /> atau dengan email <span className="hairline flex-1" />
        </div>

        <form onSubmit={submit} className="space-y-3.5" noValidate>
          {isSignup && (
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nama lengkap" className="input" autoComplete="name" />
          )}
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email"
            type="email"
            className="input"
            autoComplete="email"
          />
          <div className="relative">
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Kata sandi"
              type={show ? "text" : "password"}
              className="input pr-11"
              autoComplete={isSignup ? "new-password" : "current-password"}
            />
            <button
              type="button"
              onClick={() => setShow((v) => !v)}
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-muted hover:text-white"
              aria-label={show ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
          {error && <p className="text-[13px] text-red-300">{error}</p>}
          <button type="submit" disabled={loading} className="btn-glow w-full">
            {loading ? "Memproses..." : isSignup ? "Buat akun" : "Masuk"}
          </button>
        </form>

        <p className="mt-6 text-center text-[13.5px] text-muted">
          {isSignup ? "Sudah punya akun? " : "Belum punya akun? "}
          <Link href={isSignup ? "/masuk" : "/daftar"} className="text-sky hover:underline">
            {isSignup ? "Masuk" : "Daftar gratis"}
          </Link>
        </p>
        <p className="mt-4 text-center text-[11.5px] leading-relaxed text-muted/80">
          Versi demo: login belum tersambung ke server. Hanya nama dan email yang disimpan di browser ini, kata sandi
          tidak disimpan.
        </p>
      </div>
    </div>
  );
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z" />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.3.6 4.5 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z" />
    </svg>
  );
}
