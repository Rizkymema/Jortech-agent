"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { MonthUsage } from "./usage";

/**
 * Pemakaian Claude bulan ini dari server (/api/usage), dibagi ke semua komponen.
 * Diperbarui saat halaman dibuka, saat tab kembali aktif, tiap 30 detik, dan setelah jawaban selesai.
 */

export type UsageState = { status: "loading" | "ready" | "error"; enabled: boolean; usage: MonthUsage | null };

export const USAGE_CHANGED = "jt:usage-changed";

let state: UsageState = { status: "loading", enabled: false, usage: null };
const listeners = new Set<() => void>();
let inflight: Promise<void> | null = null;
let lastFetch = 0;

function emit(next: UsageState) {
  state = next;
  for (const l of listeners) l();
}

export function refreshUsage(force = false): Promise<void> {
  if (inflight) return inflight;
  if (!force && Date.now() - lastFetch < 5000 && state.status === "ready") return Promise.resolve();
  inflight = fetch("/api/usage", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      const data = (await res.json()) as { enabled: boolean; usage: MonthUsage };
      lastFetch = Date.now();
      emit({ status: "ready", enabled: data.enabled, usage: data.usage });
    })
    .catch(() => emit({ ...state, status: state.usage ? "ready" : "error" }))
    .finally(() => {
      inflight = null;
    });
  return inflight;
}

/** Beri tahu dashboard bahwa ada pemakaian baru (server mencatatnya sesaat setelah jawaban selesai). */
export function notifyUsageChanged() {
  if (typeof window === "undefined") return;
  window.setTimeout(() => window.dispatchEvent(new Event(USAGE_CHANGED)), 2500);
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER_STATE: UsageState = { status: "loading", enabled: false, usage: null };

export function useUsage(): UsageState {
  const snapshot = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
  const [, tick] = useState(0);

  useEffect(() => {
    void refreshUsage();
    const onChange = () => void refreshUsage(true);
    const onVisible = () => document.visibilityState === "visible" && void refreshUsage();
    window.addEventListener(USAGE_CHANGED, onChange);
    window.addEventListener("focus", onVisible);
    document.addEventListener("visibilitychange", onVisible);
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void refreshUsage(true).then(() => tick((n) => n + 1));
    }, 30_000);
    return () => {
      window.removeEventListener(USAGE_CHANGED, onChange);
      window.removeEventListener("focus", onVisible);
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, []);

  return snapshot;
}

/** Kredit terpakai bulan ini (0 selama belum dimuat). */
export function useCreditsUsed(): number {
  return useUsage().usage?.totals.credits ?? 0;
}
