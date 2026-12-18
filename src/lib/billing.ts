import type { BusinessInfo } from "@/lib/business";

/** Prova di 14 giorni, poi abbonamento mensile o annuale. */
export const TRIAL_DAYS = 14;
/** Prezzo di listino: mensile e annuale (due mesi gratis), IVA inclusa. */
export const PRICE_CENTS = 1490;
export const YEARLY_CENTS = 14900;

export function euro(cents: number) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);
}

export const PRICE_LABEL = euro(PRICE_CENTS);
export const YEARLY_LABEL = euro(YEARLY_CENTS);
/** Risparmio dell'annuale rispetto a 12 mesi. */
export const YEARLY_SAVING_LABEL = euro(PRICE_CENTS * 12 - YEARLY_CENTS);

export type PlanId = "monthly" | "yearly";
export type Plan = { id: PlanId; cents: number; label: string; interval: "month" | "year"; per: string };

/**
 * Piani per un negozio. Chi si è registrato prima di un aumento mantiene il suo prezzo
 * mensile, e l'annuale vale 10 mensilità.
 */
export function plansFor(business?: { priceLockedCents?: number | null }): Record<PlanId, Plan> {
  const monthly = business?.priceLockedCents ?? PRICE_CENTS;
  const yearly = business?.priceLockedCents ? business.priceLockedCents * 10 : YEARLY_CENTS;
  return {
    monthly: { id: "monthly", cents: monthly, label: euro(monthly), interval: "month", per: "al mese" },
    yearly: { id: "yearly", cents: yearly, label: euro(yearly), interval: "year", per: "all'anno" },
  };
}

/** Ricavo mensile equivalente di un abbonamento. */
export function monthlyValueCents(amount: number | null, interval: string | null) {
  if (!amount) return 0;
  return interval === "year" ? Math.round(amount / 12) : amount;
}
/** Costo al giorno, per i testi (es. "33 centesimi al giorno"). */
export const PRICE_PER_DAY_LABEL = `${Math.round(PRICE_CENTS / 30)} centesimi`;
/** Il prezzo comprende l'IVA. */
export const VAT_NOTE = "IVA inclusa";
/** Giorni di tolleranza dopo un pagamento non riuscito (Stripe nel frattempo riprova). */
const PAST_DUE_GRACE_DAYS = 7;

type Billing = Pick<BusinessInfo, "subscriptionStatus" | "trialEndsAt" | "currentPeriodEnd" | "stripeSubscriptionId"> &
  Partial<Pick<BusinessInfo, "cancelAtPeriodEnd">>;

export type BillingState = {
  /** Il negozio funziona: nuovi clienti, timbri, notifiche. */
  active: boolean;
  label: string;
  tone: "ok" | "warn" | "bad";
  trialDaysLeft: number | null;
};

const DAY = 24 * 60 * 60 * 1000;

export function billingState(business: Billing, now = new Date()): BillingState {
  // Disdetta programmata: attivo fino alla fine del periodo (o della prova), poi nessun addebito.
  if (business.cancelAtPeriodEnd && (business.subscriptionStatus === "active" || business.subscriptionStatus === "trialing")) {
    const end = business.subscriptionStatus === "trialing" ? business.trialEndsAt : business.currentPeriodEnd;
    if (end && end > now) {
      const date = end.toLocaleDateString("it-IT", { day: "numeric", month: "long", timeZone: "Europe/Rome" });
      return { active: true, label: `Disdetto: attivo fino al ${date}`, tone: "warn", trialDaysLeft: null };
    }
  }
  switch (business.subscriptionStatus) {
    case "free":
      return { active: true, label: "Gratuito", tone: "ok", trialDaysLeft: null };
    case "active":
      return { active: true, label: "Abbonamento attivo", tone: "ok", trialDaysLeft: null };
    case "past_due": {
      const until = (business.currentPeriodEnd?.getTime() ?? now.getTime()) + PAST_DUE_GRACE_DAYS * DAY;
      return { active: now.getTime() < until, label: "Pagamento non riuscito", tone: "warn", trialDaysLeft: null };
    }
    case "canceled": {
      // Annullato: resta attivo fino alla fine del periodo già pagato.
      const active = Boolean(business.currentPeriodEnd && business.currentPeriodEnd > now);
      return { active, label: active ? "Annullato, attivo fino a fine periodo" : "Abbonamento scaduto", tone: "bad", trialDaysLeft: null };
    }
    default: {
      const ends = business.trialEndsAt?.getTime() ?? 0;
      const left = Math.ceil((ends - now.getTime()) / DAY);
      const days = left === 1 ? "1 giorno" : `${left} giorni`;
      // Con l'abbonamento già attivato la prova prosegue e poi parte il rinnovo.
      if (left > 0 && business.stripeSubscriptionId) {
        return { active: true, label: `Prova gratuita (${days}), poi rinnovo automatico`, tone: "ok", trialDaysLeft: left };
      }
      return left > 0
        ? { active: true, label: `Prova gratuita: ${days}`, tone: left <= 3 ? "warn" : "ok", trialDaysLeft: left }
        : { active: false, label: "Prova scaduta", tone: "bad", trialDaysLeft: 0 };
    }
  }
}

export function isBusinessActive(business: Billing) {
  return billingState(business).active;
}
