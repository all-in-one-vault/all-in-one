import { defineConfig } from "vite";

// The client is served from Discord's proxy (https://<client_id>.discordsays.com).
// In dev, a tunnel (cloudflared, ngrok) points the portal's root URL Mapping at this Vite server.
export default defineConfig({
  root: "client",
  envDir: "..",
  build: { outDir: "../dist-client", emptyOutDir: true },
  server: {
    port: 5173,
    allowedHosts: true, // the tunnel host changes; tighten for shared machines
    hmr: { clientPort: 443 }, // HMR websocket comes back through the HTTPS tunnel
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: true, ws: true },
    },
  },
});
