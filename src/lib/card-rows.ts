import { inArray, sql } from "drizzle-orm";
import type { CardRow } from "@/components/cards-manager";
import { getDb } from "@/lib/db";
import { walletRegistrations } from "@/lib/db/schema";
import { searchBusinessCards } from "@/lib/loyalty";

export const CARDS_PAGE = 50;

/** Una pagina dell'elenco clienti del pannello. */
export async function cardRows(businessId: string, query: string, offset = 0): Promise<{ total: number; cards: CardRow[] }> {
  const { cards, total } = await searchBusinessCards(businessId, query, { limit: CARDS_PAGE, offset });
  const devices = cards.length
    ? await getDb()
        .select({ serial: walletRegistrations.serial, n: sql<number>`COUNT(*)` })
        .from(walletRegistrations)
        .where(inArray(walletRegistrations.serial, cards.map((card) => card.id)))
        .groupBy(walletRegistrations.serial)
    : [];
  const deviceCount = new Map(devices.map((row) => [row.serial, Number(row.n)]));
  return {
    total,
    cards: cards.map((card) => ({
      id: card.id,
      firstName: card.customer.firstName,
      lastName: card.customer.lastName,
      email: card.customer.email,
      phone: card.customer.phone,
      stamps: card.stamps,
      rewardsRedeemed: card.rewardsRedeemed,
      devices: deviceCount.get(card.id) ?? 0,
      google: Boolean(card.googleSavedAt),
    })),
  };
}
