import { and, count, desc, eq, gte, inArray, isNotNull, isNull, lt, lte, or, sql } from "drizzle-orm";
import { isBusinessActive } from "@/lib/billing";
import { getBusinessById, getBusinessLogo, type BusinessInfo } from "@/lib/business";
import { fillTemplate } from "@/lib/card-design";
import { eachLimit, inOrder } from "@/lib/concurrency";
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
/** Tessere aggiornate insieme su Google (che limita le richieste al secondo). */
const GOOGLE_PARALLEL = 4;
/** Un messaggio interrotto (es. riavvio) si riprende entro questo tempo, poi è vecchio. */
const NEWS_RESUME_MINUTES = 2 * 60;
/** Lo stesso messaggio rimandato entro questo tempo è un secondo tentativo. */
const NEWS_REPEAT_MINUTES = 10;
/** Un timbro tolto entro questo tempo è un annullamento: quella visita non conta. */
const UNDO_MINUTES = 12 * 60;

const customerColumns = {
  id: customers.id,
  email: customers.email,
  firstName: customers.firstName,
  lastName: customers.lastName,
  phone: customers.phone,
  birthday: customers.birthday,
};

async function cardsWithCustomer(where: ReturnType<typeof and>, page?: { limit: number; offset: number }) {
  const query = getDb()
    .select({ card: loyaltyCards, customer: customerColumns })
    .from(loyaltyCards)
    .innerJoin(customers, eq(customers.id, loyaltyCards.customerId))
    .where(where)
    .orderBy(desc(loyaltyCards.updatedAt), loyaltyCards.id);
  const rows = await (page ? query.limit(page.limit).offset(page.offset) : query);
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

/**
 * Ricerca per nome, email o telefono fatta dal database, una pagina alla volta.
 * Ogni parola deve comparire: «rossi mario» trova anche «Mario Rossi».
 */
export async function searchBusinessCards(businessId: string, query: string, page: { limit: number; offset: number }) {
  const words = query.trim().slice(0, 100).split(/\s+/).filter(Boolean);
  const text = sql`CONCAT_WS(' ', ${customers.firstName}, ${customers.lastName}, ${customers.email}, ${customers.phone})`;
  const where = and(
    eq(loyaltyCards.businessId, businessId),
    // «!» come carattere di escape: % e _ scritti dall'utente valgono come testo.
    ...words.map((word) => sql`${text} LIKE ${`%${word.replace(/[!%_]/g, "!$&")}%`} ESCAPE '!'`),
  );
  const [cards, [{ n }]] = await Promise.all([
    cardsWithCustomer(where, page),
    getDb().select({ n: count() }).from(loyaltyCards).innerJoin(customers, eq(customers.id, loyaltyCards.customerId)).where(where),
  ]);
  return { cards, total: Number(n) };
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

/** I dati si leggono al proprio turno: vince sempre lo stato più recente della tessera. */
function syncGoogleCard(cardId: string, notify: boolean) {
  return inOrder(`google:${cardId}`, async () => {
    const card = await getCard(cardId);
    const business = card ? await getBusinessById(card.businessId) : null;
    if (!card || !business) return false;
    await upsertObject(business, card, notify);
    return true;
  });
}

/**
 * Aggiorna le tessere nel Google Wallet di chi le ha salvate lì. Con `notify`
 * Android mostra una notifica (timbri, invito a tornare).
 */
async function syncGoogle(cardIds: string[], notify: boolean) {
  if (!getGoogleWalletConfig().configured) return 0;
  const ids = await googleCardIds(cardIds);
  let updated = 0;
  await eachLimit(ids, GOOGLE_PARALLEL, async (id) => {
    try {
      if (await syncGoogleCard(id, notify)) updated += 1;
    } catch (error) {
      console.error("[google-wallet] aggiornamento tessera fallito", error);
    }
  });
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
  await getDb().update(loyaltyCards).set({ updatedAt: new Date() }).where(inArray(loyaltyCards.id, ids));
  return notifyCards(ids, options);
}

/** Avvisa i telefoni di tessere già aggiornate. Può richiedere secondi: in cassa si fa dopo la risposta. */
export async function notifyCards(cardIds: string[], options: { notify?: boolean } = {}) {
  const [pushed, google] = await Promise.all([pushApple(cardIds), syncGoogle(cardIds, options.notify ?? false)]);
  return { pushed, google };
}

async function pushApple(ids: string[]) {
  if (ids.length === 0 || !getWalletConfig().configured) return 0;
  const db = getDb();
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
  return pushed;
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

export type StampAction = "stamp" | "unstamp" | "redeem";
export type StampResult =
  | { ok: true; stamps: number; rewardsRedeemed: number; /** Richiesta già eseguita: non è cambiato nulla. */ repeated: boolean }
  | { ok: false; reason: "missing" | "no-stamps" | "not-enough" };

/**
 * Operazione di cassa. La tessera resta bloccata finché non è salvata, così due telefoni non
 * consegnano lo stesso premio; con `opId` la stessa richiesta ripetuta vale una volta sola.
 * Chi chiama avvisa poi i telefoni con notifyCards().
 */
export async function applyStampAction(
  cardId: string,
  action: StampAction,
  options: { goal: number; userId: string | null; opId?: string; now?: Date },
): Promise<StampResult> {
  const now = options.now ?? new Date();
  return getDb().transaction(async (tx): Promise<StampResult> => {
    const [card] = await tx.select().from(loyaltyCards).where(eq(loyaltyCards.id, cardId)).for("update");
    if (!card) return { ok: false, reason: "missing" };
    const { stamps, rewardsRedeemed } = card;

    if (options.opId) {
      const [done] = await tx
        .select({ id: loyaltyStamps.id })
        .from(loyaltyStamps)
        .where(and(eq(loyaltyStamps.cardId, cardId), eq(loyaltyStamps.opId, options.opId)));
      if (done) return { ok: true, stamps, rewardsRedeemed, repeated: true };
    }
    if (action === "unstamp" && stamps === 0) return { ok: false, reason: "no-stamps" };
    if (action === "redeem" && stamps < options.goal) return { ok: false, reason: "not-enough" };

    const delta = action === "stamp" ? 1 : action === "unstamp" ? -1 : -options.goal;
    let lastVisitAt: Date | null = now;
    if (action === "unstamp") {
      const visits = and(eq(loyaltyStamps.cardId, cardId), isNull(loyaltyStamps.undoneAt));
      const [recent] = await tx
        .select({ id: loyaltyStamps.id })
        .from(loyaltyStamps)
        .where(and(visits, eq(loyaltyStamps.reason, "visit"), gte(loyaltyStamps.createdAt, addMinutes(now, -UNDO_MINUTES))))
        .orderBy(desc(loyaltyStamps.createdAt))
        .limit(1);
      lastVisitAt = card.lastVisitAt;
      if (recent) {
        await tx.update(loyaltyStamps).set({ undoneAt: now }).where(eq(loyaltyStamps.id, recent.id));
        const [previous] = await tx
          .select({ at: loyaltyStamps.createdAt })
          .from(loyaltyStamps)
          .where(and(visits, inArray(loyaltyStamps.reason, ["visit", "redeem"])))
          .orderBy(desc(loyaltyStamps.createdAt))
          .limit(1);
        lastVisitAt = previous?.at ?? null;
      }
    }

    await tx.insert(loyaltyStamps).values({
      id: crypto.randomUUID(),
      businessId: card.businessId,
      cardId,
      delta,
      reason: action === "stamp" ? "visit" : action === "unstamp" ? "manual" : "redeem",
      userId: options.userId,
      opId: options.opId ?? null,
      createdAt: now,
    });
    const next = { stamps: stamps + delta, rewardsRedeemed: rewardsRedeemed + (action === "redeem" ? 1 : 0) };
    await tx
      .update(loyaltyCards)
      .set({
        ...next,
        lastVisitAt,
        updatedAt: now,
        // Il cliente è in negozio (timbro o premio): l'invito a tornare non serve più.
        ...(action === "unstamp" ? {} : { nudgeText: "" }),
      })
      .where(eq(loyaltyCards.id, cardId));
    return { ok: true, ...next, repeated: false };
  });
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
 * Messaggio del negozio ai clienti: arriva come notifica solo a chi ha dato il consenso alle
 * promozioni (GDPR). Qui si salva; la consegna, che con molti clienti dura minuti, è deliverNews().
 * Lo stesso testo rimandato subito (risposta persa, doppio tocco) non riparte: `repeated`.
 */
export async function saveNews(businessId: string, message: string, now = new Date()) {
  const db = getDb();
  const repeated = await db.transaction(async (tx) => {
    const [row] = await tx
      .select({ news: businesses.news, newsAt: businesses.newsAt })
      .from(businesses)
      .where(eq(businesses.id, businessId))
      .for("update");
    if (row?.news === message && row.newsAt && row.newsAt > addMinutes(now, -NEWS_REPEAT_MINUTES)) return true;
    await tx.update(businesses).set({ news: message, newsAt: now }).where(eq(businesses.id, businessId));
    return false;
  });
  const [{ n }] = await db
    .select({ n: count() })
    .from(loyaltyCards)
    .where(and(eq(loyaltyCards.businessId, businessId), isNotNull(loyaltyCards.marketingConsentAt)));
  return { recipients: Number(n), repeated };
}

/** Consegna l'ultimo messaggio del negozio: iPhone tutti insieme, Android una tessera alla volta. */
export async function deliverNews(businessId: string) {
  const db = getDb();
  const rows = await db
    .select({ id: loyaltyCards.id })
    .from(loyaltyCards)
    .where(and(eq(loyaltyCards.businessId, businessId), isNotNull(loyaltyCards.marketingConsentAt)));
  const ids = rows.map((row) => row.id);
  if (ids.length === 0) return;
  await db.update(loyaltyCards).set({ updatedAt: new Date() }).where(inArray(loyaltyCards.id, ids));
  await Promise.all([pushApple(ids), deliverGoogleNews(businessId)]);
}

/** Tessere Android che non hanno ancora ricevuto l'ultimo messaggio. Ripetibile: ognuna lo riceve una volta. */
async function deliverGoogleNews(businessId: string) {
  if (!getGoogleWalletConfig().configured) return 0;
  const business = await getBusinessById(businessId);
  if (!business?.news || !business.newsAt) return 0;
  const { news, newsAt } = business;
  const pending = or(isNull(loyaltyCards.newsSentAt), lt(loyaltyCards.newsSentAt, newsAt));
  const db = getDb();
  const cards = await db
    .select({ id: loyaltyCards.id })
    .from(loyaltyCards)
    .where(
      and(
        eq(loyaltyCards.businessId, businessId),
        pending,
        // Chi si è iscritto o ha dato il consenso dopo il messaggio non lo riceve come notifica.
        lte(loyaltyCards.marketingConsentAt, newsAt),
        lte(loyaltyCards.googleWalletAt, newsAt),
      ),
    );
  let sent = 0;
  await eachLimit(cards, GOOGLE_PARALLEL, async ({ id }) => {
    // Prima si prenota: se un'altra consegna è in corso, la tessera è già sua.
    const [claim] = await db.update(loyaltyCards).set({ newsSentAt: newsAt }).where(and(eq(loyaltyCards.id, id), pending));
    if (claim.affectedRows === 0) return;
    try {
      await syncGoogleCard(id, false);
      await addObjectMessage(id, business.name, news, `news_${newsAt.getTime()}`);
      sent += 1;
    } catch (error) {
      console.error("[google-wallet] messaggio", error);
      await db.update(loyaltyCards).set({ newsSentAt: null }).where(and(eq(loyaltyCards.id, id), eq(loyaltyCards.newsSentAt, newsAt)));
    }
  });
  if (cards.length > 0) console.log(`[google-wallet] messaggio consegnato: ${sent}/${cards.length}`);
  return sent;
}

/** Riprende i messaggi recenti rimasti a metà (riavvio del server, errori di Google). */
export async function resumeNews(now = new Date()) {
  const rows = await getDb()
    .select({ id: businesses.id })
    .from(businesses)
    .where(gte(businesses.newsAt, addMinutes(now, -NEWS_RESUME_MINUTES)));
  for (const { id } of rows) await deliverGoogleNews(id);
}

/** Di giorno (ora di Roma): notifiche automatiche ed email ai titolari. */
export function isDaytime(now: Date) {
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
      // Già invitato per questa visita (o per una più recente, poi annullata).
      if (card.nudgeVisitAt && card.lastVisitAt && card.nudgeVisitAt >= card.lastVisitAt) continue;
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
