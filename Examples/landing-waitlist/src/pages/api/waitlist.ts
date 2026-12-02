import type { APIRoute } from "astro";
import { addSignup, countSignups } from "@/lib/store";
import { createRateLimiter, parseSignup } from "@/lib/validate";

export const prerender = false; // the one on-demand route; every page stays static

const allow = createRateLimiter(5, 60_000); // 5 sign-ups per minute per client address

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });

export const GET: APIRoute = async () => json({ count: await countSignups() });

export const POST: APIRoute = async ({ request, clientAddress, redirect }) => {
  const wantsJson = request.headers.get("accept")?.includes("application/json") ?? false;
  if (!allow(clientAddress ?? "unknown")) {
    return json({ ok: false, message: "Too many tries. Wait a minute and try again." }, 429);
  }

  const form = await request.formData().catch(() => null);
  const result = parseSignup({
    email: form?.get("email")?.toString() ?? "",
    company: form?.get("company")?.toString() ?? "",
  });

  if (!result.ok) {
    return wantsJson ? json({ ok: false, field: result.field, message: result.message }, 400) : redirect("/join-error", 303);
  }
  // Honeypot filled: pretend it worked so the bot learns nothing, but store nothing.
  if (result.bot) return wantsJson ? json({ ok: true, already: false, count: await countSignups() }) : redirect("/thanks", 303);

  const { added, count } = await addSignup(result.email);
  // No-JS fallback: a normal form POST lands on a static confirmation page.
  if (!wantsJson) return redirect("/thanks", 303);
  return json({ ok: true, already: !added, count });
};
