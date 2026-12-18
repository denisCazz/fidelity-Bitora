import { and, desc, eq, gte, inArray, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import { isBusinessActive } from "@/lib/billing";
import { getBusinessById, getBusinessLogo, type BusinessInfo } from "@/lib/business";
import { fillTemplate } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import {
  businesses,
  customers,
  loyaltyCards,
  loyaltyStamps,
  walletRegistrations,
  type CardWithCustomer,
  type LoyaltyCard,
} from "@/lib/db/schema";
import { addObjectMessage, getGoogleWalletConfig, googleCardIds, upsertClass, upsertObject } from "@/lib/google-wallet";
import { addMinutes, toRomeParts } from "@/lib/time";
import { isDeadToken, pushPassUpdates } from "@/lib/wallet/apns";
import { getWalletConfig } from "@/lib/wallet/config";
import { buildPass } from "@/lib/wallet/pass";

/** Le notifiche automatiche partono solo in questa fascia oraria (ora di Roma). */
const QUIET_START_HOUR = 9;
const QUIET_END_HOUR = 20;

const customerColumns = {
  id: customers.id,
  email: customers.email,
  firstName: customers.firstName,
  lastName: customers.lastName,
  phone: customers.phone,
  birthday: customers.birthday,
};

async function cardsWithCustomer(where: ReturnType<typeof and>) {
  const rows = await getDb()
    .select({ card: loyaltyCards, customer: customerColumns })
    .from(loyaltyCards)
    .innerJoin(customers, eq(customers.id, loyaltyCards.customerId))
    .where(where)
    .orderBy(desc(loyaltyCards.updatedAt));
  return rows.map((row): CardWithCustomer => ({ ...row.card, customer: row.customer }));
}

export async function getCard(cardId: string) {
  const [card] = await cardsWithCustomer(eq(loyaltyCards.id, cardId));
  return card ?? null;
}

/** Tessera di un negozio: null se non esiste o appartiene a un altro negozio. */
export async function getCardForBusiness(businessId: string, cardId: string) {
  const [card] = await cardsWithCustomer(and(eq(loyaltyCards.id, cardId), eq(loyaltyCards.businessId, businessId)));
  return card ?? null;
}

export async function getCustomerCard(customerId: string, businessId: string) {
  const [card] = await cardsWithCustomer(
    and(eq(loyaltyCards.customerId, customerId), eq(loyaltyCards.businessId, businessId)),
  );
  return card ?? null;
}

export function listBusinessCards(businessId: string) {
  return cardsWithCustomer(eq(loyaltyCards.businessId, businessId));
}

export async function logoDataUrl(businessId: string) {
  const logo = await getBusinessLogo(businessId);
  return logo ? `data:${logo.mime};base64,${logo.data.toString("base64")}` : null;
}

export async function renderCardPass(card: CardWithCustomer, business?: BusinessInfo | null) {
  const owner = business ?? (await getBusinessById(card.businessId));
  if (!owner) throw new Error("Negozio della tessera non trovato");
  return buildPass({ business: owner, card, logo: await logoDataUrl(owner.id) });
}

/** La versione del pass dipende sia dalla tessera sia dal negozio (design, messaggi). */
export function passLastModified(card: LoyaltyCard, business: Pick<BusinessInfo, "updatedAt">) {
  return card.updatedAt > business.updatedAt ? card.updatedAt : business.updatedAt;
}

/**
 * Aggiorna le tessere nel Google Wallet di chi le ha salvate lì. Con `notify`
 * Android mostra una notifica (timbri, invito a tornare).
 */
async function syncGoogle(cardIds: string[], notify: boolean) {
  if (!getGoogleWalletConfig().configured) return 0;
  const ids = await googleCardIds(cardIds);
  const businesses = new Map<string, BusinessInfo | null>();
  let updated = 0;
  for (const id of ids) {
    try {
      const card = await getCard(id);
      if (!card) continue;
      if (!businesses.has(card.businessId)) businesses.set(card.businessId, await getBusinessById(card.businessId));
      const business = businesses.get(card.businessId);
      if (!business) continue;
      await upsertObject(business, card, notify);
      updated += 1;
    } catch (error) {
      console.error("[google-wallet] aggiornamento tessera fallito", error);
    }
  }
  if (ids.length > 0) console.log(`[google-wallet] tessere aggiornate: ${updated}/${ids.length}${notify ? " con notifica" : ""}`);
  return updated;
}

/**
 * Segna le tessere come modificate e avvisa i telefoni: Apple Wallet (push, poi il
 * telefono riscarica il pass) e Google Wallet (aggiornamento diretto della tessera).
 */
export async function touchCards(cardIds: string[], options: { notify?: boolean } = {}) {
  const ids = [...new Set(cardIds)].filter(Boolean);
  if (ids.length === 0) return { pushed: 0, google: 0 };
  const db = getDb();
  await db.update(loyaltyCards).set({ updatedAt: new Date() }).where(inArray(loyaltyCards.id, ids));
  const google = await syncGoogle(ids, options.notify ?? false);

  if (!getWalletConfig().configured) return { pushed: 0, google };
  const registrations = await db.select().from(walletRegistrations).where(inArray(walletRegistrations.serial, ids));
  const results = await pushPassUpdates(registrations.map((row) => row.pushToken)).catch((error) => {
    console.error("[wallet] push fallito", error);
    return [];
  });
  const dead = results.filter(isDeadToken).map((result) => result.token);
  if (dead.length > 0) await db.delete(walletRegistrations).where(inArray(walletRegistrations.pushToken, dead));
  const failed = results.filter((result) => !result.ok && !isDeadToken(result));
  if (failed.length > 0) console.warn("[wallet] push non consegnati", failed);
  const pushed = results.filter((result) => result.ok).length;
  if (results.length > 0) {
    console.log(`[wallet] notifiche: ${pushed} inviate, ${dead.length} telefoni rimossi, ${failed.length} errori (${ids.length} tessere)`);
  }
  return { pushed, google };
}

async function cardIdsWhere(column: typeof loyaltyCards.businessId | typeof loyaltyCards.customerId, value: string) {
  const rows = await getDb().select({ id: loyaltyCards.id }).from(loyaltyCards).where(eq(column, value));
  return rows.map((row) => row.id);
}

/** Tutte le tessere di un negozio (cambio di grafica, messaggio a tutti). */
export async function touchBusinessCards(businessId: string) {
  const ids = await cardIdsWhere(loyaltyCards.businessId, businessId);
  // Su Google la grafica e le regole stanno nella classe del negozio.
  if (getGoogleWalletConfig().configured && (await googleCardIds(ids)).length > 0) {
    const business = await getBusinessById(businessId);
    if (business) await upsertClass(business).catch((error) => console.error("[google-wallet] classe", error));
  }
  return touchCards(ids);
}

/** Tutte le tessere di un cliente (ha cambiato nome nel profilo). */
export async function touchCustomerCards(customerId: string) {
  return touchCards(await cardIdsWhere(loyaltyCards.customerId, customerId));
}

export async function adjustStamps(
  card: LoyaltyCard,
  delta: number,
  reason: "visit" | "manual" | "redeem" | "birthday",
  userId: string | null,
) {
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.insert(loyaltyStamps).values({
      id: crypto.randomUUID(),
      businessId: card.businessId,
      cardId: card.id,
      delta,
      reason,
      userId,
    });
    await tx
      .update(loyaltyCards)
      .set({
        stamps: sql`GREATEST(0, ${loyaltyCards.stamps} + ${delta})`,
        ...(reason === "redeem" ? { rewardsRedeemed: sql`${loyaltyCards.rewardsRedeemed} + 1` } : {}),
        // Un timbro nuovo è una visita: l'invito a tornare non serve più.
        ...(delta > 0 ? { lastVisitAt: new Date(), nudgeText: "" } : {}),
      })
      .where(and(eq(loyaltyCards.id, card.id), eq(loyaltyCards.businessId, card.businessId)));
  });
  return touchCards([card.id], { notify: true });
}

export async function redeemReward(card: LoyaltyCard, goal: number, userId: string | null) {
  if (card.stamps < goal) return null;
  return adjustStamps(card, -goal, "redeem", userId);
}

/** Telefoni con la tessera nel Wallet (ricevono aggiornamenti e notifiche). */
export async function countDevices(cardId: string) {
  const rows = await getDb()
    .select({ serial: walletRegistrations.serial })
    .from(walletRegistrations)
    .where(eq(walletRegistrations.serial, cardId));
  return rows.length;
}

/**
 * Messaggio del negozio ai clienti: arriva come notifica solo a chi ha dato il
 * consenso alle promozioni (GDPR). Restituisce anche quanti clienti lo ricevono.
 */
export async function broadcastMessage(businessId: string, message: string) {
  const db = getDb();
  await db.update(businesses).set({ news: message, newsAt: new Date() }).where(eq(businesses.id, businessId));
  const rows = await db
    .select({ id: loyaltyCards.id })
    .from(loyaltyCards)
    .where(and(eq(loyaltyCards.businessId, businessId), isNotNull(loyaltyCards.marketingConsentAt)));
  const ids = rows.map((row) => row.id);
  const result = await touchCards(ids);
  if (getGoogleWalletConfig().configured) {
    const business = await getBusinessById(businessId);
    for (const id of await googleCardIds(ids)) {
      await addObjectMessage(id, business?.name ?? "Novità", message).catch((error) =>
        console.error("[google-wallet] messaggio", error),
      );
    }
  }
  return { ...result, recipients: ids.length };
}

function isDaytime(now: Date) {
  const hour = Number(toRomeParts(now).hour);
  return hour >= QUIET_START_HOUR && hour < QUIET_END_HOUR;
}

/**
 * Lavoro periodico: per i negozi che l'hanno attivato manda l'invito a tornare
 * N giorni dopo l'ultima visita (una volta per visita, solo di giorno).
 */
export async function runLoyaltyScheduler(now = new Date()) {
  if (!isDaytime(now)) return { nudges: 0, birthdays: 0 };
  const birthdays = await sendBirthdayGreetings(now);
  const db = getDb();
  const published = await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.status, "published"));

  let nudges = 0;
  for (const { id } of published) {
    const business = await getBusinessById(id);
    if (!business || business.design.refillDays <= 0 || !isBusinessActive(business)) continue;
    const due = addMinutes(now, -business.design.refillDays * 24 * 60);
    // Visite troppo vecchie (es. appena attivato l'invito) non generano notifiche.
    const tooOld = addMinutes(due, -14 * 24 * 60);
    const cards = await cardsWithCustomer(
      and(
        eq(loyaltyCards.businessId, id),
        // L'invito a tornare è promozionale: solo con il consenso.
        isNotNull(loyaltyCards.marketingConsentAt),
        isNotNull(loyaltyCards.lastVisitAt),
        lte(loyaltyCards.lastVisitAt, due),
        gte(loyaltyCards.lastVisitAt, tooOld),
      ),
    );
    const touched: string[] = [];
    for (const card of cards) {
      if (card.nudgeVisitAt && card.lastVisitAt && card.nudgeVisitAt.getTime() === card.lastVisitAt.getTime()) continue;
      await db
        .update(loyaltyCards)
        .set({
          nudgeText: fillTemplate(business.design.refillMessage, card.customer.firstName).slice(0, 255),
          nudgeVisitAt: card.lastVisitAt,
        })
        .where(eq(loyaltyCards.id, card.id));
      touched.push(card.id);
    }
    if (touched.length > 0) {
      await touchCards(touched, { notify: true });
      nudges += touched.length;
    }
  }
  return { nudges, birthdays };
}

/** Il compleanno è oggi? Chi è nato il 29 febbraio lo festeggia il 28 negli anni non bisestili. */
export function isBirthdayToday(birthday: string | null, today: { year: string; month: string; day: string }) {
  if (!birthday || !/^\d{4}-\d{2}-\d{2}$/.test(birthday)) return false;
  const monthDay = birthday.slice(5);
  const year = Number(today.year);
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const target = monthDay === "02-29" && !leap ? "02-28" : monthDay;
  return target === `${today.month}-${today.day}`;
}

/**
 * Auguri di compleanno: una volta all'anno, di giorno, ai clienti che hanno dato il
 * consenso alle promozioni, per i negozi che li hanno attivati. Può regalare timbri.
 */
export async function sendBirthdayGreetings(now = new Date()) {
  const db = getDb();
  const today = toRomeParts(now);
  const year = Number(today.year);
  const published = await db.select({ id: businesses.id }).from(businesses).where(eq(businesses.status, "published"));
  let sent = 0;
  for (const { id } of published) {
    const business = await getBusinessById(id);
    if (!business || !business.design.birthdayEnabled || !isBusinessActive(business)) continue;
    const cards = await cardsWithCustomer(
      and(
        eq(loyaltyCards.businessId, id),
        isNotNull(loyaltyCards.marketingConsentAt),
        isNotNull(customers.birthday),
        or(isNull(loyaltyCards.birthdayYear), lt(loyaltyCards.birthdayYear, year)),
      ),
    );
    const touched: string[] = [];
    for (const card of cards) {
      if (!isBirthdayToday(card.customer.birthday, today)) continue;
      const gift = business.design.birthdayStamps;
      await db.transaction(async (tx) => {
        if (gift > 0) {
          await tx.insert(loyaltyStamps).values({
            id: crypto.randomUUID(),
            businessId: id,
            cardId: card.id,
            delta: gift,
            reason: "birthday",
            userId: null,
          });
        }
        await tx
          .update(loyaltyCards)
          .set({
            birthdayYear: year,
            nudgeText: fillTemplate(business.design.birthdayMessage, card.customer.firstName).slice(0, 255),
            ...(gift > 0 ? { stamps: sql`${loyaltyCards.stamps} + ${gift}` } : {}),
          })
          .where(eq(loyaltyCards.id, card.id));
      });
      touched.push(card.id);
    }
    if (touched.length > 0) {
      await touchCards(touched, { notify: true });
      sent += touched.length;
    }
  }
  if (sent > 0) console.log(`[compleanni] auguri inviati: ${sent}`);
  return sent;
}
