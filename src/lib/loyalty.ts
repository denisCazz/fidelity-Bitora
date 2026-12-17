import { and, eq, inArray, isNotNull, lte, gte, sql } from "drizzle-orm";
import { getBusinessById, getBusinessLogo, type BusinessInfo } from "@/lib/business";
import { fillTemplate } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businesses, loyaltyCards, loyaltyStamps, walletRegistrations, type LoyaltyCard } from "@/lib/db/schema";
import { addMinutes, toRomeParts } from "@/lib/time";
import { isDeadToken, pushPassUpdates } from "@/lib/wallet/apns";
import { getWalletConfig } from "@/lib/wallet/config";
import { buildPass } from "@/lib/wallet/pass";

/** Le notifiche automatiche partono solo in questa fascia oraria (ora di Roma). */
const QUIET_START_HOUR = 9;
const QUIET_END_HOUR = 20;

/** Tessera di un'azienda: null se non esiste o appartiene a un'altra azienda. */
export async function getCardForBusiness(businessId: string, cardId: string) {
  const [card] = await getDb()
    .select()
    .from(loyaltyCards)
    .where(and(eq(loyaltyCards.id, cardId), eq(loyaltyCards.businessId, businessId)));
  return card ?? null;
}

export async function findCardByEmail(businessId: string, email: string) {
  const [card] = await getDb()
    .select()
    .from(loyaltyCards)
    .where(and(eq(loyaltyCards.businessId, businessId), eq(loyaltyCards.email, email)));
  return card ?? null;
}

export async function logoDataUrl(businessId: string) {
  const logo = await getBusinessLogo(businessId);
  return logo ? `data:${logo.mime};base64,${logo.data.toString("base64")}` : null;
}

export async function renderCardPass(card: LoyaltyCard, business?: BusinessInfo | null) {
  const owner = business ?? (await getBusinessById(card.businessId));
  if (!owner) throw new Error("Azienda della tessera non trovata");
  return buildPass({ business: owner, card, logo: await logoDataUrl(owner.id) });
}

/** La versione del pass dipende sia dalla tessera sia dall'azienda (design, messaggi). */
export function passLastModified(card: LoyaltyCard, business: Pick<BusinessInfo, "updatedAt">) {
  return card.updatedAt > business.updatedAt ? card.updatedAt : business.updatedAt;
}

/**
 * Segna le tessere come modificate e avvisa i telefoni registrati.
 * Il telefono riscarica il pass e mostra le notifiche dei campi cambiati.
 */
export async function touchCards(cardIds: string[]) {
  const ids = [...new Set(cardIds)].filter(Boolean);
  if (ids.length === 0) return { pushed: 0 };
  const db = getDb();
  await db.update(loyaltyCards).set({ updatedAt: new Date() }).where(inArray(loyaltyCards.id, ids));

  if (!getWalletConfig().configured) return { pushed: 0 };
  const registrations = await db.select().from(walletRegistrations).where(inArray(walletRegistrations.serial, ids));
  const results = await pushPassUpdates(registrations.map((row) => row.pushToken)).catch((error) => {
    console.error("[wallet] push fallito", error);
    return [];
  });
  const dead = results.filter(isDeadToken).map((result) => result.token);
  if (dead.length > 0) await db.delete(walletRegistrations).where(inArray(walletRegistrations.pushToken, dead));
  const failed = results.filter((result) => !result.ok && !isDeadToken(result));
  if (failed.length > 0) console.warn("[wallet] push non consegnati", failed);
  return { pushed: results.filter((result) => result.ok).length };
}

/** Avvisa tutte le tessere di un'azienda (es. dopo un cambio di grafica o un messaggio). */
export async function touchBusinessCards(businessId: string) {
  const rows = await getDb()
    .select({ id: loyaltyCards.id })
    .from(loyaltyCards)
    .where(eq(loyaltyCards.businessId, businessId));
  return touchCards(rows.map((row) => row.id));
}

export async function adjustStamps(card: LoyaltyCard, delta: number, reason: "visit" | "manual" | "redeem") {
  const db = getDb();
  await db.transaction(async (tx) => {
    await tx.insert(loyaltyStamps).values({
      id: crypto.randomUUID(),
      businessId: card.businessId,
      cardId: card.id,
      delta,
      reason,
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
  await touchCards([card.id]);
}

export async function redeemReward(card: LoyaltyCard, goal: number) {
  if (card.stamps < goal) return false;
  await adjustStamps(card, -goal, "redeem");
  return true;
}

/** Messaggio a tutte le tessere dell'azienda: arriva come notifica sul telefono. */
export async function broadcastMessage(businessId: string, message: string) {
  await getDb()
    .update(businesses)
    .set({ news: message, newsAt: new Date(), updatedAt: new Date() })
    .where(eq(businesses.id, businessId));
  return touchBusinessCards(businessId);
}

function isDaytime(now: Date) {
  const hour = Number(toRomeParts(now).hour);
  return hour >= QUIET_START_HOUR && hour < QUIET_END_HOUR;
}

/**
 * Lavoro periodico: per le aziende che l'hanno attivato manda l'invito a tornare
 * N giorni dopo l'ultima visita (una volta per visita, solo di giorno).
 */
export async function runLoyaltyScheduler(now = new Date()) {
  if (!isDaytime(now)) return { nudges: 0 };
  const db = getDb();
  const published = await db
    .select({ id: businesses.id })
    .from(businesses)
    .where(eq(businesses.status, "published"));

  let nudges = 0;
  for (const { id } of published) {
    const business = await getBusinessById(id);
    if (!business || business.design.refillDays <= 0) continue;
    const due = addMinutes(now, -business.design.refillDays * 24 * 60);
    // Visite troppo vecchie (es. appena attivato l'invito) non generano notifiche.
    const tooOld = addMinutes(due, -14 * 24 * 60);
    const cards = await db
      .select()
      .from(loyaltyCards)
      .where(
        and(
          eq(loyaltyCards.businessId, id),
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
          nudgeText: fillTemplate(business.design.refillMessage, card.firstName).slice(0, 255),
          nudgeVisitAt: card.lastVisitAt,
        })
        .where(eq(loyaltyCards.id, card.id));
      touched.push(card.id);
    }
    if (touched.length > 0) {
      await touchCards(touched);
      nudges += touched.length;
    }
  }
  return { nudges };
}
