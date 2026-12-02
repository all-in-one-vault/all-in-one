// @ts-check
import node from "@astrojs/node";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://orbitask.example", // REQUIRED for canonical URLs and OG tags
  trailingSlash: "ignore",
  // Static by default; only /api/waitlist opts out with `prerender = false`.
  // The template note suggests the Cloudflare adapter for deploys; Node standalone is used here so it runs locally.
  adapter: node({ mode: "standalone" }),
  vite: { plugins: [tailwindcss()] },
});
