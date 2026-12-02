// @ts-check
import mdx from "@astrojs/mdx";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, envField } from "astro/config";

export default defineConfig({
  site: "https://example.com", // REQUIRED for canonical URLs, sitemap and RSS
  trailingSlash: "ignore",
  build: { format: "directory" },
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
  integrations: [
    mdx(),
    sitemap({
      // /docs/ is only a redirect page, so keep it out too
      filter: (page) => !page.endsWith("/404/") && !page.endsWith("/docs/") && !page.includes("/drafts/"),
    }),
  ],
  env: {
    schema: {
      PUBLIC_PLAUSIBLE_DOMAIN: envField.string({ context: "client", access: "public", optional: true }),
      PUBLIC_CF_BEACON_TOKEN: envField.string({ context: "client", access: "public", optional: true }),
      PUBLIC_APP_URL: envField.string({ context: "client", access: "public", default: "https://app.example.com" }),
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
