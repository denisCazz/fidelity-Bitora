import { eq } from "drizzle-orm";
import { defaultDesign } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businessMembers, businesses, customers, loyaltyCards, loyaltyStamps, users } from "@/lib/db/schema";

export const DAY = 24 * 60 * 60 * 1000;
const id = () => crypto.randomUUID();

export async function makeBusiness(values: Partial<typeof businesses.$inferInsert> = {}) {
  const row = {
    id: id(),
    slug: id(),
    name: "Bar Prova",
    status: "published" as const,
    design: { ...defaultDesign("Bar Prova"), goal: 5 },
    subscriptionStatus: "active" as const,
    ...values,
  };
  await getDb().insert(businesses).values(row);
  return row;
}

export async function makeOwner(businessId: string, email = `${id()}@example.com`) {
  const userId = id();
  await getDb().insert(users).values({ id: userId, email, name: "Titolare", passwordHash: "x" });
  await getDb().insert(businessMembers).values({ businessId, userId, role: "owner" });
  return { id: userId, email };
}

export async function makeCard(
  businessId: string,
  card: Partial<typeof loyaltyCards.$inferInsert> = {},
  customer: Partial<typeof customers.$inferInsert> = {},
) {
  const customerId = id();
  await getDb()
    .insert(customers)
    .values({ id: customerId, email: `${customerId}@example.com`, firstName: "Anna", lastName: "Bianchi", ...customer });
  const row = { id: id(), businessId, customerId, authToken: "t", ...card };
  await getDb().insert(loyaltyCards).values(row);
  return row.id;
}

export async function readCard(cardId: string) {
  const [card] = await getDb().select().from(loyaltyCards).where(eq(loyaltyCards.id, cardId));
  return card;
}

export const readStamps = (cardId: string) => getDb().select().from(loyaltyStamps).where(eq(loyaltyStamps.cardId, cardId));
