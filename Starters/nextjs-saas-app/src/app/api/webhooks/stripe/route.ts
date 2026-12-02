import { eq } from "drizzle-orm";
import type Stripe from "stripe";
import { db } from "@/db";
import { billing } from "@/db/schema";
import { env } from "@/env";
import { stripe } from "@/lib/billing";

export async function POST(req: Request) {
  if (!env.STRIPE_WEBHOOK_SECRET) return new Response("Webhook not configured", { status: 500 });

  const signature = req.headers.get("stripe-signature");
  if (!signature) return new Response("Missing signature", { status: 400 });

  const body = await req.text(); // raw body is required for signature checks
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    return new Response("Bad signature", { status: 400 });
  }

  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      const userId = s.client_reference_id;
      if (userId) {
        await db
          .update(billing)
          .set({
            plan: "pro",
            provider: "stripe",
            customerId: typeof s.customer === "string" ? s.customer : (s.customer?.id ?? null),
            subscriptionId: typeof s.subscription === "string" ? s.subscription : (s.subscription?.id ?? null),
          })
          .where(eq(billing.userId, userId));
      }
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      await db.update(billing).set({ plan: "free", subscriptionId: null }).where(eq(billing.subscriptionId, sub.id));
      break;
    }
    default:
      break; // acknowledge everything else
  }

  return Response.json({ received: true });
}
