import { defineConfig } from "vite";

export default defineConfig({
  base: "./", // relative paths so the zip works on itch.io and portals
  build: { target: "es2022", assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
  test: { include: ["src/**/*.test.ts"] },
});
