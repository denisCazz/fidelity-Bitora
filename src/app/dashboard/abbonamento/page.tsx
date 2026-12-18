import type { Metadata } from "next";
import { Check } from "lucide-react";
import { BillingActions } from "@/components/billing-actions";
import { PRICE_LABEL, TRIAL_DAYS, billingState } from "@/lib/billing";
import { requireStaff } from "@/lib/session";
import { stripeConfigured } from "@/lib/stripe";
import { formatRomeDate } from "@/lib/time";

export const metadata: Metadata = { title: "Abbonamento" };
export const dynamic = "force-dynamic";

const included = [
  "Tessera personalizzata con il tuo logo e i tuoi colori",
  "Clienti illimitati, su Apple Wallet e dal sito (Google Wallet in arrivo)",
  "Notifiche gratuite a ogni timbro e messaggi a tutti i clienti",
  "QR da stampare, staff e più sedi",
];

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/abbonamento">) {
  const { business, role } = await requireStaff();
  const { ok } = await searchParams;
  const state = billingState(business);
  const tone = { ok: "bg-emerald-50 text-emerald-800", warn: "bg-amber-50 text-amber-800", bad: "bg-red-50 text-red-700" }[state.tone];
  const subscribed = Boolean(business.stripeSubscriptionId) && business.subscriptionStatus !== "canceled";
  const date = (value: Date | null) => (value ? formatRomeDate(value, { day: "numeric", month: "long", year: "numeric" }) : "");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-medium">Abbonamento</h1>
        <p className="mt-1 text-muted">
          {TRIAL_DAYS} giorni di prova gratuita, poi {PRICE_LABEL} al mese per negozio. Disdici quando vuoi.
        </p>
      </div>
      {ok ? (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          Grazie! L&apos;abbonamento è stato attivato: lo stato si aggiorna entro pochi secondi.
        </p>
      ) : null}

      <section className="panel space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-medium">{business.name}</p>
          <span className={`rounded-full px-3 py-1 text-sm ${tone}`}>{state.label}</span>
        </div>
        {business.subscriptionStatus === "trialing" && business.trialEndsAt ? (
          <p className="text-sm text-muted">La prova termina il {date(business.trialEndsAt)}.</p>
        ) : null}
        {business.currentPeriodEnd && business.subscriptionStatus !== "trialing" && business.subscriptionStatus !== "free" ? (
          <p className="text-sm text-muted">
            {business.subscriptionStatus === "canceled" ? "Attivo fino al" : "Prossimo rinnovo il"} {date(business.currentPeriodEnd)}.
          </p>
        ) : null}
        {!state.active ? (
          <p className="text-sm text-red-700">
            Il negozio è sospeso: i clienti non possono iscriversi e non si possono dare timbri. Le tessere già emesse
            restano nei telefoni e tornano attive appena rinnovi.
          </p>
        ) : null}

        {business.subscriptionStatus === "free" ? null : role !== "owner" ? (
          <p className="text-sm text-muted">Solo il titolare può gestire l&apos;abbonamento.</p>
        ) : !stripeConfigured() ? (
          <p className="text-sm text-muted">I pagamenti online saranno attivi a breve: per attivare subito scrivi a Bitora.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {!subscribed || business.subscriptionStatus === "past_due" ? <BillingActions mode="checkout" /> : null}
            {business.stripeCustomerId ? <BillingActions mode="portal" /> : null}
          </div>
        )}
      </section>

      <section className="panel">
        <p className="text-3xl font-medium">
          {PRICE_LABEL}
          <span className="text-base font-normal text-muted"> / mese</span>
        </p>
        <ul className="mt-4 space-y-2 text-sm">
          {included.map((item) => (
            <li key={item} className="flex gap-2">
              <Check className="size-4 shrink-0 text-emerald-600" />
              {item}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
