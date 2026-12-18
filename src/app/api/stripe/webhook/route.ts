import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { businesses, type SubscriptionStatus } from "@/lib/db/schema";
import { stripe, verifyStripeSignature } from "@/lib/stripe";
import { webhookSecret } from "@/lib/stripe-setup";

type Subscription = {
  id: string;
  customer: string;
  status: string;
  trial_end: number | null;
  cancel_at_period_end?: boolean;
  current_period_end?: number;
  items?: { data?: { current_period_end?: number; price?: { unit_amount?: number | null; recurring?: { interval?: string } | null } }[] };
  metadata?: { business_id?: string };
};

function mapStatus(status: string): SubscriptionStatus {
  if (status === "active") return "active";
  if (status === "trialing") return "trialing";
  if (status === "past_due" || status === "unpaid") return "past_due";
  return "canceled";
}

const toDate = (seconds?: number | null) => (seconds ? new Date(seconds * 1000) : null);

async function businessIdFor(subscription: Subscription) {
  if (subscription.metadata?.business_id) return subscription.metadata.business_id;
  const [row] = await getDb()
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.stripeSubscriptionId, subscription.id));
  return row?.id ?? null;
}

async function applySubscription(subscription: Subscription) {
  const businessId = await businessIdFor(subscription);
  if (!businessId) {
    console.warn("[stripe] abbonamento senza negozio", subscription.id);
    return;
  }
  const periodEnd = subscription.current_period_end ?? subscription.items?.data?.[0]?.current_period_end;
  const status = mapStatus(subscription.status);
  await getDb()
    .update(businesses)
    .set({
      subscriptionStatus: status,
      stripeCustomerId: subscription.customer,
      stripeSubscriptionId: subscription.id,
      currentPeriodEnd: toDate(periodEnd),
      cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end) && status !== "canceled",
      ...(subscription.items?.data?.[0]?.price
        ? {
            planAmount: subscription.items.data[0].price.unit_amount ?? null,
            planInterval: subscription.items.data[0].price.recurring?.interval === "year" ? ("year" as const) : ("month" as const),
          }
        : {}),
      ...(status === "trialing" && subscription.trial_end ? { trialEndsAt: toDate(subscription.trial_end) } : {}),
    })
    .where(eq(businesses.id, businessId));
  console.log(`[stripe] negozio ${businessId.slice(0, 8)}: abbonamento ${status}`);
}

/** Eventi Stripe: aggiornano lo stato dell'abbonamento del negozio. */
export async function POST(request: Request) {
  const secret = await webhookSecret();
  const payload = await request.text();
  if (!secret || !verifyStripeSignature(payload, request.headers.get("stripe-signature"), secret)) {
    return new Response("firma non valida", { status: 400 });
  }
  const event = JSON.parse(payload) as { type: string; data: { object: Record<string, unknown> } };
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as { subscription?: string; client_reference_id?: string; customer?: string };
        if (session.client_reference_id && session.customer) {
          await getDb()
            .update(businesses)
            .set({ stripeCustomerId: session.customer, stripeSubscriptionId: session.subscription ?? null })
            .where(eq(businesses.id, session.client_reference_id));
        }
        if (session.subscription) await applySubscription(await stripe<Subscription>("GET", `/subscriptions/${session.subscription}`));
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await applySubscription(event.data.object as unknown as Subscription);
        break;
      default:
        break;
    }
  } catch (error) {
    console.error("[stripe] webhook", event.type, error);
    return new Response("errore", { status: 500 });
  }
  return new Response("ok");
}
