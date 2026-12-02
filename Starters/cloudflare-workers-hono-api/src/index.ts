import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { secureHeaders } from "hono/secure-headers";
import { requestId } from "hono/request-id";
import { HTTPException } from "hono/http-exception";
import { zValidator } from "@hono/zod-validator";
import { requireAdmin } from "./auth";
import { FeedbackInput, ListQuery, decodeCursor, encodeCursor, type FeedbackRow } from "./schema";

const app = new Hono<{ Bindings: Env }>();

app.use("*", requestId());
app.use("*", secureHeaders());
app.use(
  "/v1/*",
  cors({
    origin: (origin, c) => (c.env.ALLOWED_ORIGINS.split(",").includes(origin) ? origin : null),
    allowMethods: ["GET", "POST", "DELETE"],
    allowHeaders: ["Content-Type", "Authorization"],
    maxAge: 600,
  }),
);

app.get("/health", (c) => c.json({ ok: true }));

// Public: submit feedback. Rate limited per client IP, 16 KB body cap, schema validated.
app.post(
  "/v1/feedback",
  bodyLimit({ maxSize: 16 * 1024 }),
  async (c, next) => {
    const ip = c.req.header("CF-Connecting-IP") ?? "unknown";
    const { success } = await c.env.SUBMIT_LIMITER.limit({ key: ip });
    if (!success) return c.json({ error: "rate_limited" }, 429);
    await next();
  },
  zValidator("json", FeedbackInput, (result, c) => {
    if (!result.success) return c.json({ error: "invalid", issues: result.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })) }, 400);
  }),
  async (c) => {
    const input = c.req.valid("json");
    const id = crypto.randomUUID();
    const now = Date.now();
    await c.env.DB.prepare(
      "INSERT INTO feedback (id, app, kind, message, email, app_version, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
      .bind(id, input.app, input.kind, input.message, input.email ?? null, input.appVersion ?? null, now)
      .run();
    return c.json({ id }, 201);
  },
);

// Admin: list newest first with keyset pagination (stable under inserts, no OFFSET scans).
app.get("/v1/feedback", requireAdmin, zValidator("query", ListQuery), async (c) => {
  const { app: appName, limit, cursor } = c.req.valid("query");
  const after = cursor ? decodeCursor(cursor) : null;
  if (cursor && !after) throw new HTTPException(400, { message: "bad cursor" });

  const stmt = after
    ? c.env.DB.prepare(
        "SELECT * FROM feedback WHERE app = ? AND (created_at < ? OR (created_at = ? AND id < ?)) ORDER BY created_at DESC, id DESC LIMIT ?",
      ).bind(appName, after.createdAt, after.createdAt, after.id, limit + 1)
    : c.env.DB.prepare("SELECT * FROM feedback WHERE app = ? ORDER BY created_at DESC, id DESC LIMIT ?").bind(appName, limit + 1);

  const { results } = await stmt.all<FeedbackRow>();
  const page = results.slice(0, limit);
  const last = page.at(-1);
  return c.json({ items: page, nextCursor: results.length > limit && last ? encodeCursor(last) : null });
});

app.delete("/v1/feedback/:id", requireAdmin, async (c) => {
  const { meta } = await c.env.DB.prepare("DELETE FROM feedback WHERE id = ?").bind(c.req.param("id")).run();
  return meta.changes ? c.body(null, 204) : c.json({ error: "not_found" }, 404);
});

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((err, c) => {
  if (err instanceof HTTPException) return c.json({ error: err.message }, err.status);
  console.error({ requestId: c.get("requestId"), err: String(err) });
  return c.json({ error: "internal", requestId: c.get("requestId") }, 500);
});

export async function purgeOld(env: Env, now = Date.now()): Promise<number> {
  const days = Number(env.RETENTION_DAYS) || 180;
  const { meta } = await env.DB.prepare("DELETE FROM feedback WHERE created_at < ?").bind(now - days * 86_400_000).run();
  return meta.changes;
}

export default {
  fetch: app.fetch,
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(purgeOld(env).then((n) => console.log({ purged: n })));
  },
} satisfies ExportedHandler<Env>;
