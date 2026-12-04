import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  // Isi skill terkunci (skills/**) dibaca dari disk oleh tool MCP jorgtech_get_skill.
  outputFileTracingIncludes: {
    "/api/mcp": ["./skills/**/*"],
  },
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
