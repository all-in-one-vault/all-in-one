"use server";

import { redirect } from "next/navigation";
import { createCheckoutUrl } from "@/lib/billing";
import { requireUser } from "@/lib/session";

export async function startCheckout(): Promise<void> {
  const user = await requireUser();
  const url = await createCheckoutUrl({ id: user.id, email: user.email });
  redirect(url as never); // external URL; typedRoutes only knows internal routes
}
