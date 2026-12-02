import "server-only";
import { createPolar, type Polar } from "@polar-sh/sdk/2026-10";
import Stripe from "stripe";
import { env } from "@/env";

export type BillingUser = { id: string; email: string };

let stripeClient: Stripe | undefined;
export function stripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) throw new Error("STRIPE_SECRET_KEY missing");
  stripeClient ??= new Stripe(env.STRIPE_SECRET_KEY);
  return stripeClient;
}

let polarClient: Polar | undefined;
function polar(): Polar {
  if (!env.POLAR_ACCESS_TOKEN) throw new Error("POLAR_ACCESS_TOKEN missing");
  polarClient ??= createPolar({ accessToken: env.POLAR_ACCESS_TOKEN, environment: env.POLAR_SERVER });
  return polarClient;
}

/** Returns the hosted checkout URL to redirect to. */
export async function createCheckoutUrl(user: BillingUser): Promise<string> {
  const successUrl = `${env.NEXT_PUBLIC_APP_URL}/dashboard/billing?status=success`;
  const cancelUrl = `${env.NEXT_PUBLIC_APP_URL}/dashboard/billing?status=cancelled`;

  switch (env.BILLING_PROVIDER) {
    case "stripe": {
      if (!env.STRIPE_PRICE_PRO) throw new Error("STRIPE_PRICE_PRO missing");
      const session = await stripe().checkout.sessions.create({
        mode: "subscription",
        line_items: [{ price: env.STRIPE_PRICE_PRO, quantity: 1 }],
        customer_email: user.email,
        client_reference_id: user.id,
        subscription_data: { metadata: { userId: user.id } },
        allow_promotion_codes: true,
        success_url: successUrl,
        cancel_url: cancelUrl,
      });
      if (!session.url) throw new Error("Stripe returned no checkout URL");
      return session.url;
    }
    case "polar": {
      if (!env.POLAR_PRODUCT_PRO) throw new Error("POLAR_PRODUCT_PRO missing");
      const checkout = await polar().checkouts.create({
        products: [env.POLAR_PRODUCT_PRO],
        customer_email: user.email,
        external_customer_id: user.id,
        success_url: successUrl,
      });
      return checkout.url;
    }
    default:
      throw new Error("Billing is disabled (BILLING_PROVIDER=none)");
  }
}
