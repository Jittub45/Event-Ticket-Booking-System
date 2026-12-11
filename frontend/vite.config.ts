import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig as defineTestConfig } from "vitest/config";

export default defineTestConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: { "/api": process.env.API_PROXY_TARGET ?? "http://127.0.0.1:3000" },
  },
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    include: ["tests/**/*.test.tsx"],
    coverage: { include: ["src/**/*.{ts,tsx}"] },
  },
});
