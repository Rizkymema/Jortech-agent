"use client";

import { useCallback, useEffect, useSyncExternalStore } from "react";
import { KEYS, usePersistentState } from "./store";
import { NO_PROJECTS, type Project } from "./projects";

/**
 * Proyek: di server (Vercel Blob) bila penyimpanan aktif, supaya hasil dari Claude/AI lain lewat MCP dan dari situs
 * masuk ke folder proyek yang sama dan bisa dipantau dari perangkat mana pun. Bila belum aktif, memakai browser.
 * Proyek lama di browser diimpor ke server sekali saat penyimpanan pertama kali aktif.
 */

type ServerState = { status: "loading" | "server" | "local"; projects: Project[] };

let state: ServerState = { status: "loading", projects: [] };
const listeners = new Set<() => void>();
let inflight: Promise<void> | null = null;
const IMPORT_FLAG = "jt:projects-imported";

function emit(next: ServerState) {
  state = next;
  for (const l of listeners) l();
}

async function fetchProjects(): Promise<{ enabled: boolean; projects: Project[] } | null> {
  try {
    const res = await fetch("/api/projects", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as { enabled: boolean; projects: Project[] };
  } catch {
    return null;
  }
}

function readLocal(): Project[] {
  try {
    const raw = window.localStorage.getItem(KEYS.projects);
    const list = raw ? (JSON.parse(raw) as Project[]) : [];
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function refreshProjects(): Promise<void> {
  if (inflight) return inflight;
  inflight = (async () => {
    const data = await fetchProjects();
    if (!data || !data.enabled) {
      if (state.status === "loading") emit({ status: "local", projects: [] });
      return;
    }
    let projects = data.projects;
    // Impor sekali proyek lama dari browser.
    try {
      const local = readLocal();
      if (local.length && !window.localStorage.getItem(IMPORT_FLAG)) {
        const res = await fetch("/api/projects", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ import: local }) });
        if (res.ok) {
          window.localStorage.setItem(IMPORT_FLAG, "1");
          projects = (await fetchProjects())?.projects ?? projects;
        }
      }
    } catch {
      // abaikan; dicoba lagi lain kali
    }
    emit({ status: "server", projects });
  })().finally(() => {
    inflight = null;
  });
  return inflight;
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const SERVER_SNAPSHOT: ServerState = { status: "loading", projects: [] };

async function putProject(p: Project): Promise<Project | null> {
  try {
    const res = await fetch(`/api/projects/${encodeURIComponent(p.id)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(p),
    });
    if (!res.ok) return null;
    return ((await res.json()) as { project: Project }).project;
  } catch {
    return null;
  }
}

/**
 * Ubah papan tugas di server (tugas bisa bertambah lewat MCP saat dashboard terbuka, jadi tidak ikut simpan proyek penuh).
 * Mengembalikan pesan galat, atau null bila berhasil.
 */
export async function taskRequest(projectId: string, method: "POST" | "PATCH" | "DELETE", body?: object, taskId?: string): Promise<string | null> {
  const url = `/api/projects/${encodeURIComponent(projectId)}/tasks${taskId ? `/${encodeURIComponent(taskId)}` : ""}`;
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    const data = (await res.json().catch(() => ({}))) as { project?: Project; error?: string };
    if (!res.ok || !data.project) return data.error ?? "Gagal menyimpan tugas.";
    emit({ ...state, projects: state.projects.map((p) => (p.id === projectId ? data.project! : p)) });
    return null;
  } catch {
    return "Gagal terhubung ke server.";
  }
}

export function useProjects() {
  const server = useSyncExternalStore(subscribe, () => state, () => SERVER_SNAPSHOT);
  const [local, setLocal] = usePersistentState<Project[]>(KEYS.projects, NO_PROJECTS);
  const onServer = server.status === "server";

  useEffect(() => {
    void refreshProjects();
    const onFocus = () => document.visibilityState === "visible" && void refreshProjects();
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onFocus);
    // Hasil dari Claude/AI lain lewat MCP muncul tanpa perlu memuat ulang halaman.
    const timer = window.setInterval(() => document.visibilityState === "visible" && void refreshProjects(), 20_000);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onFocus);
      window.clearInterval(timer);
    };
  }, []);

  const update = useCallback(
    (id: string, fn: (p: Project) => Project) => {
      if (!onServer) {
        setLocal((list) => list.map((p) => (p.id === id ? fn(p) : p)));
        return;
      }
      const current = state.projects.find((p) => p.id === id);
      if (!current) return;
      const next = fn(current);
      emit({ ...state, projects: state.projects.map((p) => (p.id === id ? next : p)) });
      void putProject(next).then((saved) => {
        if (saved) emit({ ...state, projects: state.projects.map((p) => (p.id === id ? { ...saved, ...next, results: saved.results, tasks: saved.tasks } : p)) });
      });
    },
    [onServer, setLocal],
  );

  const create = useCallback(
    (p: Project) => {
      if (!onServer) {
        setLocal((list) => [p, ...list]);
        return;
      }
      emit({ ...state, projects: [p, ...state.projects] });
      void putProject(p);
    },
    [onServer, setLocal],
  );

  const remove = useCallback(
    (id: string) => {
      if (!onServer) {
        setLocal((list) => list.filter((p) => p.id !== id));
        return;
      }
      emit({ ...state, projects: state.projects.filter((p) => p.id !== id) });
      void fetch(`/api/projects/${encodeURIComponent(id)}`, { method: "DELETE" }).catch(() => {});
    },
    [onServer, setLocal],
  );

  return {
    projects: onServer ? server.projects : local,
    /** "server" = tersimpan di server (bisa menerima hasil dari MCP); "local" = hanya di browser ini. */
    storage: server.status,
    update,
    create,
    remove,
    refresh: refreshProjects,
  };
}
