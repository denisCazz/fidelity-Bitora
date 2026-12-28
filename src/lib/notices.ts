import { and, count, eq, gt, isNull, lte, or, type SQL } from "drizzle-orm";
import { plansFor } from "@/lib/billing";
import { appUrl } from "@/lib/config";
import { getDb } from "@/lib/db";
import { businessMembers, businessNotices, businesses, loyaltyCards, users } from "@/lib/db/schema";
import { emailConfigured, sendOwnerNoticeEmail } from "@/lib/email";
import { RETENTION } from "@/lib/legal";
import { isDaytime } from "@/lib/loyalty";
import { addMinutes, formatRomeDate } from "@/lib/time";

export type NoticeKind = "trial-ending" | "trial-ended" | "trial-lapsed" | "data-deletion";
type NoticeBusiness = { name: string; endsAt: Date; customers: number; price: string };

/** Giorni prima della cancellazione dei dati in cui si avvisa il titolare. */
const DELETION_NOTICE_DAYS = 30;

/** Inizio e fine (in giorni dalla scadenza) in cui un avviso ha senso: fuori da qui è tardi. */
const WINDOWS: Record<NoticeKind, [from: number, to: number]> = {
  "trial-ending": [-3, 0],
  "trial-ended": [0, 3],
  "trial-lapsed": [7, 14],
  "data-deletion": [RETENTION.inactiveBusinessDays - DELETION_NOTICE_DAYS, RETENTION.inactiveBusinessDays],
};

const longDate = (date: Date) => formatRomeDate(date, { day: "numeric", month: "long", year: "numeric" });
const cardsText = (n: number) => (n === 1 ? "1 cliente ha la tua tessera" : `${n} clienti hanno la tua tessera`);

export function noticeText(kind: NoticeKind, { name, endsAt, customers, price }: NoticeBusiness) {
  const cards = customers > 0 ? `Finora ${cardsText(customers)}.` : "";
  const deletion = longDate(addMinutes(endsAt, RETENTION.inactiveBusinessDays * 24 * 60));
  switch (kind) {
    case "trial-ending":
      return {
        subject: `La prova di ${name} finisce il ${longDate(endsAt)}`,
        title: "La prova sta per finire",
        paragraphs: [
          `La prova gratuita di ${name} finisce il ${longDate(endsAt)}. ${cards}`.trim(),
          `Per continuare a dare timbri attiva l'abbonamento: ${price} al mese, disdici quando vuoi. Se non lo attivi non paghi nulla: il negozio si sospende.`,
        ],
        action: "Attiva l'abbonamento",
      };
    case "trial-ended":
      return {
        subject: `${name}: la prova è finita, la tessera è sospesa`,
        title: "La prova è finita",
        paragraphs: [
          `Da ora ${name} non può dare timbri né accettare nuovi clienti. ${cards}`.trim(),
          `Clienti e timbri sono al sicuro: attivando l'abbonamento (${price} al mese) riparti da dove eri rimasto.`,
        ],
        action: "Riattiva la tessera",
      };
    case "trial-lapsed":
      return {
        subject: `${name}: la tessera è ancora sospesa`,
        title: "La tua tessera è ancora sospesa",
        paragraphs: [
          `La prova di ${name} è finita il ${longDate(endsAt)}. ${cards}`.trim(),
          `Conserviamo i dati fino al ${deletion}: fino ad allora puoi riattivare la tessera o scaricare l'elenco dei clienti. È l'ultimo promemoria sulla prova.`,
        ],
        action: "Vai al pannello",
      };
    case "data-deletion":
      return {
        subject: `${name}: i dati saranno cancellati il ${deletion}`,
        title: "Cancellazione dei dati",
        paragraphs: [
          `${name} è sospeso da quasi un anno. Il ${deletion} cancelleremo in modo definitivo il negozio, le tessere e i timbri. ${cards}`.trim(),
          "Se vuoi tenerli, riattiva l'abbonamento o scarica l'elenco dei clienti prima di quella data.",
        ],
        action: "Vai al pannello",
      };
  }
}

/** Email di servizio ai titolari, una volta per tipo e scadenza. Si riprova al giro dopo se l'invio fallisce. */
export async function sendOwnerNotices(now = new Date(), send = sendOwnerNoticeEmail) {
  if (!emailConfigured() || !isDaytime(now)) return 0;
  const db = getDb();
  const trial = and(eq(businesses.subscriptionStatus, "trialing"), isNull(businesses.stripeSubscriptionId));
  let sent = 0;

  for (const kind of Object.keys(WINDOWS) as NoticeKind[]) {
    const [from, to] = WINDOWS[kind];
    const inWindow = (column: typeof businesses.trialEndsAt | typeof businesses.currentPeriodEnd): SQL | undefined =>
      and(lte(column, addMinutes(now, -from * 24 * 60)), gt(column, addMinutes(now, -to * 24 * 60)));
    const rows = await db
      .select({
        id: businesses.id,
        name: businesses.name,
        status: businesses.subscriptionStatus,
        trialEndsAt: businesses.trialEndsAt,
        currentPeriodEnd: businesses.currentPeriodEnd,
        priceLockedCents: businesses.priceLockedCents,
      })
      .from(businesses)
      .where(
        or(
          and(trial, inWindow(businesses.trialEndsAt)),
          kind === "data-deletion" ? and(eq(businesses.subscriptionStatus, "canceled"), inWindow(businesses.currentPeriodEnd)) : undefined,
        ),
      );

    for (const row of rows) {
      const endsAt = row.status === "canceled" ? row.currentPeriodEnd : row.trialEndsAt;
      if (!endsAt) continue;
      const key = and(eq(businessNotices.businessId, row.id), eq(businessNotices.kind, kind), eq(businessNotices.refAt, endsAt));
      const [claim] = await db.insert(businessNotices).ignore().values({ businessId: row.id, kind, refAt: endsAt });
      if (claim.affectedRows === 0) continue;

      const [owners, [{ n }]] = await Promise.all([
        db
          .select({ email: users.email })
          .from(businessMembers)
          .innerJoin(users, eq(users.id, businessMembers.userId))
          .where(and(eq(businessMembers.businessId, row.id), eq(businessMembers.role, "owner"))),
        db.select({ n: count() }).from(loyaltyCards).where(eq(loyaltyCards.businessId, row.id)),
      ]);
      const text = noticeText(kind, { name: row.name, endsAt, customers: Number(n), price: plansFor(row).monthly.label });
      let delivered = 0;
      for (const { email } of owners) {
        const result = await send({ to: email, businessName: row.name, url: `${appUrl()}/dashboard/abbonamento`, ...text }).catch((error) => {
          console.error("[avvisi]", kind, error);
          return { sent: false };
        });
        if (result.sent) delivered += 1;
      }
      if (delivered > 0) sent += 1;
      else await db.delete(businessNotices).where(key);
    }
  }
  if (sent > 0) console.log(`[avvisi] email ai titolari: ${sent}`);
  return sent;
}
