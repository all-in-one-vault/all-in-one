import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { WebSocketServer } from "ws";
import { createApp } from "./app.js";
import { createDiscordApi } from "./discord-api.js";

function required(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var ${name} (see .env.example)`);
  return v;
}

const { app } = createApp(
  createDiscordApi({
    clientId: required("DISCORD_CLIENT_ID"),
    clientSecret: required("DISCORD_CLIENT_SECRET"),
    botToken: required("DISCORD_BOT_TOKEN"),
  }),
);

// In production one process serves the built client and the API on the same origin.
app.use("/*", serveStatic({ root: "./dist-client" }));

const port = Number(process.env.PORT ?? 3001);
const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 });
const server = serve({ fetch: app.fetch, port, websocket: { server: wss } }, (info) => {
  console.log(`listening on http://localhost:${info.port}`);
});

const shutdown = () => server.close(() => process.exit(0));
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
