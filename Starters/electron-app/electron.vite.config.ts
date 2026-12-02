import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "electron-vite";
import { resolve } from "node:path";

export default defineConfig({
  main: {
    resolve: { alias: { "@shared": resolve("src/shared") } },
    build: { outDir: "out/main" },
  },
  preload: {
    resolve: { alias: { "@shared": resolve("src/shared") } },
    build: { outDir: "out/preload" },
  },
  renderer: {
    root: "src/renderer",
    resolve: { alias: { "@shared": resolve("src/shared"), "@renderer": resolve("src/renderer/src") } },
    plugins: [react(), tailwindcss()],
    build: { outDir: "out/renderer" },
  },
});
