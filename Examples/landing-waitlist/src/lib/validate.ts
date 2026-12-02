import { z } from "astro/zod";

/** What the form posts. `company` is a honeypot: people never see it, bots fill it in. */
export const Signup = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .max(254, "That email is too long.")
    .pipe(z.email("Enter an email like name@example.com.")),
  company: z.string().max(200).optional().default(""),
});

export type SignupResult =
  | { ok: true; email: string; bot: boolean }
  | { ok: false; field: "email"; message: string };

export function parseSignup(input: Record<string, unknown>): SignupResult {
  const parsed = Signup.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, field: "email", message: issue?.message ?? "Check your email address." };
  }
  return { ok: true, email: parsed.data.email, bot: parsed.data.company.length > 0 };
}

/** Fixed-window limiter: max `limit` hits per key per `windowMs`. In memory, so per process. */
export function createRateLimiter(limit: number, windowMs: number) {
  const hits = new Map<string, { count: number; resetAt: number }>();
  return (key: string, now = Date.now()): boolean => {
    const entry = hits.get(key);
    if (!entry || now >= entry.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return true;
    }
    entry.count += 1;
    return entry.count <= limit;
  };
}
