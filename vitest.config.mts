import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    environment: "node",
    include: ["tests/**/*.test.ts"],
    // Tes tidak boleh menyentuh layanan sungguhan: kosongkan kredensial produksi.
    env: { ANTHROPIC_API_KEY: "", BLOB_READ_WRITE_TOKEN: "", MCP_API_KEY: "tes-mcp", DASHBOARD_LOGIN: "off" },
  },
});
