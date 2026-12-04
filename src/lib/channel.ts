import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Jalur (channel) setiap permintaan, ditentukan dari JENIS KREDENSIAL di route, bukan dari parameter klien:
 *  - "mcp": kredensial MCP (MCP_API_KEY atau token OAuth) di /api/mcp. Klien AI yang berpikir; server tidak boleh memanggil model AI.
 *  - "app": sesi login aplikasi Jorgtech (cookie). Server menjalankan model AI dan memotong kredit.
 * Tanpa konteks (undefined) diperlakukan sebagai "tidak diizinkan memanggil AI".
 */
export type Channel = "mcp" | "app";

const store = new AsyncLocalStorage<{ channel: Channel }>();

export function runWithChannel<T>(channel: Channel, fn: () => T): T {
  return store.run({ channel }, fn);
}

export function currentChannel(): Channel | undefined {
  return store.getStore()?.channel;
}

export class ChannelError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ChannelError";
  }
}

/** Pengaman keras: hanya jalur aplikasi yang boleh memanggil model AI di server. */
export function assertAiAllowed(): void {
  const channel = currentChannel();
  if (channel !== "app") {
    throw new ChannelError(
      channel === "mcp"
        ? "Jalur MCP tidak boleh memanggil model AI di server Jorgtech (biaya ditanggung klien AI)."
        : "Pemanggilan model AI di luar jalur aplikasi ditolak.",
    );
  }
}
