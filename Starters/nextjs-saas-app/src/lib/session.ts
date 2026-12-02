import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { auth } from "./auth";

/** Session or null. Cached per request so layouts + pages share one lookup. */
export const getSession = cache(async () => auth.api.getSession({ headers: await headers() }));

/** Use in every protected page, server action and route handler. */
export async function requireUser() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  return session.user;
}
