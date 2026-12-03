"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * State kecil yang tersimpan di localStorage dan tersinkron antar komponen.
 * Semua akses dibungkus try/catch: di mode privat atau saat storage penuh,
 * aplikasi tetap jalan memakai nilai di memori.
 */
type Listener = () => void;

const listeners = new Map<string, Set<Listener>>();
const cache = new Map<string, unknown>();

function read<T>(key: string, fallback: T): T {
  if (cache.has(key)) return cache.get(key) as T;
  let value = fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw != null) value = JSON.parse(raw) as T;
  } catch {
    // abaikan: pakai fallback
  }
  cache.set(key, value);
  return value;
}

function write<T>(key: string, value: T) {
  cache.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage penuh / diblokir: nilai tetap hidup di memori
  }
  listeners.get(key)?.forEach((l) => l());
}

export function usePersistentState<T>(key: string, fallback: T) {
  const subscribe = useCallback(
    (listener: Listener) => {
      let set = listeners.get(key);
      if (!set) {
        set = new Set();
        listeners.set(key, set);
      }
      set.add(listener);
      return () => {
        set.delete(listener);
      };
    },
    [key],
  );

  const value = useSyncExternalStore(
    subscribe,
    () => read(key, fallback),
    () => fallback,
  );

  const setValue = useCallback(
    (next: T | ((prev: T) => T)) => {
      const prev = read(key, fallback);
      const resolved =
        typeof next === "function" ? (next as (p: T) => T)(prev) : next;
      write(key, resolved);
    },
    [key, fallback],
  );

  return [value, setValue] as const;
}

/* ---------- Kunci & bentuk data ---------- */

export type User = { name: string; email: string; provider: "email" | "google" };

export type Workspace = {
  id: string;
  name: string;
  group: "Bisnis" | "Klien" | "Pribadi";
  color: string;
};

export const KEYS = {
  user: "jt:user",
  workspaces: "jt:workspaces",
  activeWorkspace: "jt:active-workspace",
  drive: "jt:drive",
  connectors: "jt:connectors",
  mcpKey: "jt:mcp-key",
  gallery: "jt:gallery",
  videos: "jt:videos",
  plan: "jt:plan",
  canvas: "jt:canvas",
  projects: "jt:projects",
  credits: "jt:credits",
  /** Model Claude pilihan pengguna; string kosong berarti pakai bawaan server. */
  model: "jt:model",
  /** Daftar agen di halaman chat disembunyikan (layar lebar). */
  chatSidebarHidden: "jt:chat-sidebar-hidden",
  /** Lebar panel pratinjau (px) pilihan pengguna; 0 = bawaan. */
  panelWidth: "jt:panel-width",
  /** Id agen yang sudah direkrut (dipasang sebagai skill pemanggil MCP di Claude/AI lain). */
  recruited: "jt:recruited",
  transactions: "jt:transactions",
  readNews: "jt:read-news",
  chat: (agent: string) => `jt:chat:${agent}`,
} as const;

export const NO_USER: User | null = null;
export const NO_WORKSPACES: Workspace[] = [];
export const EMPTY_STRING = "";
export const NO_STRINGS: string[] = [];

/* ---------- Akses di luar komponen (dipakai ai-client) ---------- */

/** Model pilihan pengguna; string kosong berarti pakai bawaan server. */
export function readSelectedModel(): string {
  return read<string>(KEYS.model, "");
}

export type Transaction = { id: string; date: string; label: string; amount: number; credits: number; status: "Berhasil" | "Menunggu" };
export const NO_TRANSACTIONS: Transaction[] = [];

/**
 * Hapus sekali data contoh dari versi demo yang masih tersimpan di browser:
 * berkas & proyek contoh, saldo kredit palsu, transaksi/voucher/paket palsu, dan tanda baca kabar lama.
 */
export function cleanDemoData() {
  if (typeof window === "undefined") return;
  const FLAG = "jt:clean-demo-v1";
  try {
    if (window.localStorage.getItem(FLAG)) return;
    const files = read<{ id: string }[]>(KEYS.drive, []);
    if (Array.isArray(files)) write(KEYS.drive, files.filter((f) => !/^seed\d+$/.test(f.id)));
    const projects = read<{ id: string }[]>(KEYS.projects, []);
    if (Array.isArray(projects)) write(KEYS.projects, projects.filter((p) => p.id !== "proj_sambal"));
    for (const key of [KEYS.credits, KEYS.transactions, KEYS.plan, KEYS.readNews, "jt:vouchers", KEYS.connectors]) {
      window.localStorage.removeItem(key);
      cache.delete(key);
      listeners.get(key)?.forEach((l) => l());
    }
    window.localStorage.setItem(FLAG, "1");
  } catch {
    // penyimpanan diblokir: abaikan
  }
}
