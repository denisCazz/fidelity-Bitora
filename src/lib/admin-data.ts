import { and, count, desc, eq, gte, isNull, sql } from "drizzle-orm";
import { normalizeDesign } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businessMembers, businesses, customers, loyaltyCards, loyaltyStamps, users } from "@/lib/db/schema";
import { addMinutes, toRomeParts } from "@/lib/time";

/** Tutti i negozi con titolari, clienti e attività recente (pannello admin). */
export async function adminBusinesses() {
  const db = getDb();
  const since = addMinutes(new Date(), -30 * 24 * 60);
  const [rows, owners, cardCounts, stampCounts] = await Promise.all([
    db
      .select({
        id: businesses.id,
        slug: businesses.slug,
        name: businesses.name,
        status: businesses.status,
        design: businesses.design,
        subscriptionStatus: businesses.subscriptionStatus,
        trialEndsAt: businesses.trialEndsAt,
        currentPeriodEnd: businesses.currentPeriodEnd,
        stripeCustomerId: businesses.stripeCustomerId,
        stripeSubscriptionId: businesses.stripeSubscriptionId,
        cancelAtPeriodEnd: businesses.cancelAtPeriodEnd,
        planAmount: businesses.planAmount,
        planInterval: businesses.planInterval,
        createdAt: businesses.createdAt,
        publishedAt: businesses.publishedAt,
      })
      .from(businesses)
      .orderBy(desc(businesses.createdAt)),
    db
      .select({ businessId: businessMembers.businessId, name: users.name, email: users.email })
      .from(businessMembers)
      .innerJoin(users, eq(users.id, businessMembers.userId))
      .where(eq(businessMembers.role, "owner")),
    db.select({ businessId: loyaltyCards.businessId, n: count() }).from(loyaltyCards).groupBy(loyaltyCards.businessId),
    db
      .select({ businessId: loyaltyStamps.businessId, n: count() })
      .from(loyaltyStamps)
      .where(and(eq(loyaltyStamps.reason, "visit"), isNull(loyaltyStamps.undoneAt), gte(loyaltyStamps.createdAt, since)))
      .groupBy(loyaltyStamps.businessId),
  ]);
  const cardsBy = new Map(cardCounts.map((row) => [row.businessId, Number(row.n)]));
  const stampsBy = new Map(stampCounts.map((row) => [row.businessId, Number(row.n)]));
  return rows.map((row) => ({
    ...row,
    design: normalizeDesign(row.design, row.name),
    owners: owners.filter((owner) => owner.businessId === row.id),
    customers: cardsBy.get(row.id) ?? 0,
    stamps30: stampsBy.get(row.id) ?? 0,
  }));
}

export async function adminCustomers(query: string) {
  const db = getDb();
  const q = `%${query.trim().toLowerCase()}%`;
  const rows = await db
    .select({
      id: customers.id,
      email: customers.email,
      firstName: customers.firstName,
      lastName: customers.lastName,
      phone: customers.phone,
      createdAt: customers.createdAt,
      cards: sql<string>`GROUP_CONCAT(${businesses.name} ORDER BY ${businesses.name} SEPARATOR ', ')`,
      cardCount: sql<number>`COUNT(${loyaltyCards.id})`,
      stamps: sql<number>`COALESCE(SUM(${loyaltyCards.stamps}), 0)`,
    })
    .from(customers)
    .leftJoin(loyaltyCards, eq(loyaltyCards.customerId, customers.id))
    .leftJoin(businesses, eq(businesses.id, loyaltyCards.businessId))
    .where(
      query.trim()
        ? sql`LOWER(CONCAT_WS(' ', ${customers.firstName}, ${customers.lastName}, ${customers.email}, ${customers.phone})) LIKE ${q}`
        : undefined,
    )
    .groupBy(customers.id)
    .orderBy(desc(customers.createdAt))
    .limit(500);
  return rows.map((row) => ({ ...row, cardCount: Number(row.cardCount), stamps: Number(row.stamps) }));
}

export async function adminUsers() {
  const db = getDb();
  const [rows, memberships] = await Promise.all([
    db.select({ id: users.id, name: users.name, email: users.email, createdAt: users.createdAt }).from(users).orderBy(desc(users.createdAt)),
    db
      .select({ userId: businessMembers.userId, businessId: businessMembers.businessId, role: businessMembers.role, name: businesses.name, slug: businesses.slug })
      .from(businessMembers)
      .innerJoin(businesses, eq(businesses.id, businessMembers.businessId)),
  ]);
  const owners = (businessId: string) => memberships.filter((item) => item.businessId === businessId && item.role === "owner").length;
  return rows.map((row) => ({
    ...row,
    memberships: memberships
      .filter((item) => item.userId === row.id)
      .map((item) => ({ ...item, soleOwner: item.role === "owner" && owners(item.businessId) === 1 })),
  }));
}

/** Iscrizioni per giorno (ora di Roma), ultimi N giorni, per negozi e clienti. */
export async function signupsByDay(days: number) {
  const db = getDb();
  const since = addMinutes(new Date(), -days * 24 * 60);
  const [biz, cust] = await Promise.all([
    db.select({ at: businesses.createdAt }).from(businesses).where(gte(businesses.createdAt, since)),
    db.select({ at: customers.createdAt }).from(customers).where(gte(customers.createdAt, since)),
  ]);
  const list: { day: string; businesses: number; customers: number }[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    list.push({ day: toRomeParts(addMinutes(new Date(), -i * 24 * 60)).date, businesses: 0, customers: 0 });
  }
  const index = new Map(list.map((row, i) => [row.day, i]));
  for (const row of biz) {
    const i = index.get(toRomeParts(row.at).date);
    if (i !== undefined) list[i].businesses += 1;
  }
  for (const row of cust) {
    const i = index.get(toRomeParts(row.at).date);
    if (i !== undefined) list[i].customers += 1;
  }
  return list;
}
