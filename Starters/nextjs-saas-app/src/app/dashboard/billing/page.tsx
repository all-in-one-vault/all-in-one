import { eq } from "drizzle-orm";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { db } from "@/db";
import { billing } from "@/db/schema";
import { env } from "@/env";
import { requireUser } from "@/lib/session";
import { startCheckout } from "./actions";

export const metadata = { title: "Billing" };

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const user = await requireUser();
  const { status } = await searchParams; // Next 16: searchParams is async
  const [row] = await db.select().from(billing).where(eq(billing.userId, user.id));
  const plan = row?.plan ?? "free";

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Billing</h1>
      {status === "success" && (
        <p role="status" className="text-sm">
          Thanks! Your plan updates as soon as the payment provider confirms (usually seconds).
        </p>
      )}
      <Card className="space-y-3">
        <CardTitle>Current plan: {plan === "pro" ? "Pro" : "Free"}</CardTitle>
        <CardDescription>Free: 3 projects. Pro: unlimited projects.</CardDescription>
        {plan === "free" && env.BILLING_PROVIDER !== "none" && (
          <form action={startCheckout}>
            <Button type="submit">Upgrade to Pro</Button>
          </form>
        )}
        {env.BILLING_PROVIDER === "none" && (
          <p className="text-sm text-muted-foreground">Billing is off (BILLING_PROVIDER=none).</p>
        )}
      </Card>
    </div>
  );
}
