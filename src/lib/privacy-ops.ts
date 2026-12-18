import { and, asc, eq, inArray } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { businesses, customers, loyaltyCards, loyaltyStamps, walletRegistrations } from "@/lib/db/schema";
import { deactivateObject, getGoogleWalletConfig } from "@/lib/google-wallet";

/** Su Google le tessere eliminate diventano inattive (su Apple il pass smette di aggiornarsi). */
async function deactivateGoogle(cardIds: string[]) {
  if (cardIds.length === 0 || !getGoogleWalletConfig().configured) return;
  const rows = await getDb().select({ id: loyaltyCards.id, google: loyaltyCards.googleWalletAt }).from(loyaltyCards).where(inArray(loyaltyCards.id, cardIds));
  for (const row of rows) {
    if (row.google) await deactivateObject(row.id).catch((error) => console.error("[google-wallet] disattivazione", error));
  }
}

/** Elimina tessere (uscita da un negozio, cancellazione dal pannello): timbri e dispositivi vanno via a cascata. */
export async function deleteCards(cardIds: string[]) {
  if (cardIds.length === 0) return;
  await deactivateGoogle(cardIds);
  await getDb().delete(loyaltyCards).where(inArray(loyaltyCards.id, cardIds));
}

/** Diritto all'oblio: account cliente e tutte le sue tessere. */
export async function deleteCustomer(customerId: string) {
  const db = getDb();
  const cards = await db.select({ id: loyaltyCards.id }).from(loyaltyCards).where(eq(loyaltyCards.customerId, customerId));
  await deactivateGoogle(cards.map((card) => card.id));
  await db.delete(customers).where(eq(customers.id, customerId));
  console.log(`[privacy] account cliente ${customerId.slice(0, 8)} cancellato (${cards.length} tessere)`);
}

/** Diritto di accesso e portabilità: tutti i dati del cliente in JSON. */
export async function exportCustomer(customerId: string) {
  const db = getDb();
  const [customer] = await db.select().from(customers).where(eq(customers.id, customerId));
  if (!customer) return null;
  const cards = await db
    .select({ card: loyaltyCards, business: businesses.name, slug: businesses.slug })
    .from(loyaltyCards)
    .innerJoin(businesses, eq(businesses.id, loyaltyCards.businessId))
    .where(eq(loyaltyCards.customerId, customerId));
  const ids = cards.map((row) => row.card.id);
  const [stamps, devices] = ids.length
    ? await Promise.all([
        db.select().from(loyaltyStamps).where(inArray(loyaltyStamps.cardId, ids)).orderBy(asc(loyaltyStamps.createdAt)),
        db.select({ serial: walletRegistrations.serial, createdAt: walletRegistrations.createdAt }).from(walletRegistrations).where(inArray(walletRegistrations.serial, ids)),
      ])
    : [[], []];
  return {
    generatedAt: new Date().toISOString(),
    account: {
      email: customer.email,
      firstName: customer.firstName,
      lastName: customer.lastName,
      phone: customer.phone || null,
      birthday: customer.birthday,
      createdAt: customer.createdAt,
    },
    cards: cards.map(({ card, business, slug }) => ({
      business,
      page: `/c/${slug}`,
      stamps: card.stamps,
      rewardsRedeemed: card.rewardsRedeemed,
      joinedAt: card.createdAt,
      privacyNoticeAcceptedAt: card.consentAt,
      marketingConsentAt: card.marketingConsentAt,
      lastVisitAt: card.lastVisitAt,
      walletDevices: devices.filter((device) => device.serial === card.id).map((device) => ({ addedAt: device.createdAt })),
      googleWallet: Boolean(card.googleWalletAt),
      history: stamps
        .filter((stamp) => stamp.cardId === card.id)
        .map((stamp) => ({ at: stamp.createdAt, change: stamp.delta, type: stamp.reason })),
    })),
  };
}

export async function cardOfCustomer(customerId: string, businessId: string) {
  const [card] = await getDb()
    .select()
    .from(loyaltyCards)
    .where(and(eq(loyaltyCards.customerId, customerId), eq(loyaltyCards.businessId, businessId)));
  return card ?? null;
}
