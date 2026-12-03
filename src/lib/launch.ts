import { routeAgent } from "./agent-router";
import type { Agent } from "./data";

/** Anggota tim yang paling cocok untuk sebuah tugas (router yang sama dengan MCP jorgtech_kerjakan). */
export function matchAgent(text: string): Agent {
  return routeAgent(text).agent;
}

const KEY = "jt:launch";

/** Simpan tugas dari kotak peluncur agar langsung dikirim saat halaman chat terbuka. */
export function setLaunch(agentId: string, text: string) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify({ agentId, text }));
  } catch {
    // abaikan
  }
}

export function peekLaunch(agentId: string): string | null {
  try {
    const raw = window.sessionStorage.getItem(KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as { agentId: string; text: string };
    return data.agentId === agentId ? data.text : null;
  } catch {
    return null;
  }
}

export function clearLaunch() {
  try {
    window.sessionStorage.removeItem(KEY);
  } catch {
    // abaikan
  }
}
