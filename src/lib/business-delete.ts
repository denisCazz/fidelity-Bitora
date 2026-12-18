import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { businesses, loyaltyCards } from "@/lib/db/schema";
import { deactivateObject, getGoogleWalletConfig } from "@/lib/google-wallet";
import { stripe, stripeConfigured } from "@/lib/stripe";

/**
 * Cancella un negozio e tutti i dati dei suoi clienti (tessere, timbri, inviti).
 * L'eventuale abbonamento Stripe viene chiuso subito, senza altri addebiti.
 * Gli account cliente restano: contengono le tessere degli altri negozi.
 */
export async function deleteBusiness(businessId: string, reason: string) {
  const db = getDb();
  const [business] = await db
    .select({ id: businesses.id, name: businesses.name, sub: businesses.stripeSubscriptionId, status: businesses.subscriptionStatus })
    .from(businesses)
    .where(eq(businesses.id, businessId));
  if (!business) return false;

  if (business.sub && business.status !== "canceled" && stripeConfigured()) {
    await stripe("POST", `/subscriptions/${business.sub}/cancel`).catch((error) => {
      // Già chiuso su Stripe: si procede.
      if (!String(error).includes("No such subscription")) throw error;
    });
  }
  if (getGoogleWalletConfig().configured) {
    const cards = await db.select({ id: loyaltyCards.id, google: loyaltyCards.googleWalletAt }).from(loyaltyCards).where(eq(loyaltyCards.businessId, businessId));
    for (const card of cards) if (card.google) await deactivateObject(card.id).catch(() => {});
  }
  await db.delete(businesses).where(eq(businesses.id, businessId));
  console.log(`[privacy] negozio ${business.name} (${businessId.slice(0, 8)}) cancellato: ${reason}`);
  return true;
}
