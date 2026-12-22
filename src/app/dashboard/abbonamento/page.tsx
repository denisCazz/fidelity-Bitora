import type { Metadata } from "next";
import Link from "next/link";
import { Check, Download, FileText } from "lucide-react";
import { BillingActions } from "@/components/billing-actions";
import { DangerZone } from "@/components/danger-zone";
import { SubscriptionActions } from "@/components/subscription-actions";
import { PRICE_CENTS, TRIAL_DAYS, VAT_NOTE, billingState, euro, plansFor } from "@/lib/billing";
import { RETENTION } from "@/lib/legal";
import { requireStaff } from "@/lib/session";
import { stripeConfigured } from "@/lib/stripe";
import { formatRomeDate } from "@/lib/time";

export const metadata: Metadata = { title: "Abbonamento e dati" };
export const dynamic = "force-dynamic";

const included = [
  "Tessera personalizzata con il tuo logo e i tuoi colori",
  "Clienti illimitati, su Apple Wallet e dal sito (Google Wallet in arrivo)",
  "Notifiche a ogni timbro e messaggi ai clienti",
  "QR da stampare, staff e più sedi",
];

export default async function BillingPage({ searchParams }: PageProps<"/dashboard/abbonamento">) {
  const { business, role } = await requireStaff();
  const { ok } = await searchParams;
  const isOwner = role === "owner";
  const state = billingState(business);
  const tone = { ok: "bg-emerald-50 text-emerald-800", warn: "bg-amber-50 text-amber-800", bad: "bg-red-50 text-red-700" }[state.tone];
  const date = (value: Date | null) => (value ? formatRomeDate(value, { day: "numeric", month: "long", year: "numeric" }) : "");
  const hasSubscription = Boolean(business.stripeSubscriptionId) && business.subscriptionStatus !== "canceled";
  const periodEnd = business.subscriptionStatus === "trialing" ? business.trialEndsAt : business.currentPeriodEnd;
  const months = Math.round(RETENTION.inactiveBusinessDays / 30);
  const plans = plansFor(business);
  const locked = Boolean(business.priceLockedCents && business.priceLockedCents < PRICE_CENTS);
  const current = business.planAmount
    ? `${euro(business.planAmount)} ${business.planInterval === "year" ? "all'anno" : "al mese"}`
    : null;
  const canSubscribe = isOwner && stripeConfigured() && business.subscriptionStatus !== "free" && (!hasSubscription || business.subscriptionStatus === "past_due");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Abbonamento e dati</h1>
        <p className="mt-1 text-muted">
          {TRIAL_DAYS} giorni di prova gratuita, poi {plans.monthly.label} al mese o {plans.yearly.label} all&apos;anno ({VAT_NOTE}).
          Nessun vincolo: disdici quando vuoi.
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
          <p className="text-sm text-muted">
            La prova termina il {date(business.trialEndsAt)}.{" "}
            {hasSubscription
              ? business.cancelAtPeriodEnd
                ? "Hai disdetto: alla fine della prova non verrà addebitato nulla."
                : `Alla fine della prova parte il primo addebito${current ? ` di ${current}` : ""}.`
              : "Se non attivi l'abbonamento, alla fine della prova il negozio si sospende: nessun addebito."}
          </p>
        ) : null}
        {current && hasSubscription ? <p className="text-sm text-muted">Piano: {current} ({VAT_NOTE}).</p> : null}
        {business.currentPeriodEnd && business.subscriptionStatus === "active" ? (
          <p className="text-sm text-muted">
            {business.cancelAtPeriodEnd ? "Attivo fino al" : "Prossimo rinnovo il"} {date(business.currentPeriodEnd)}.
          </p>
        ) : null}
        {!state.active ? (
          <p className="text-sm text-red-700">
            Il negozio è sospeso: i clienti non possono iscriversi e non si possono dare timbri. Le tessere già emesse restano
            nei telefoni e tornano attive appena rinnovi. Senza rinnovo i dati vengono cancellati dopo {months} mesi.
          </p>
        ) : null}

        {business.subscriptionStatus === "free" ? null : !isOwner ? (
          <p className="text-sm text-muted">Solo il titolare può gestire l&apos;abbonamento.</p>
        ) : !stripeConfigured() ? (
          <p className="text-sm text-muted">I pagamenti online saranno attivi a breve: per attivare subito scrivi a Bitora.</p>
        ) : (
          <div className="flex flex-wrap items-start gap-3">
            {hasSubscription && business.subscriptionStatus !== "past_due" ? (
              <SubscriptionActions canceled={business.cancelAtPeriodEnd} endLabel={date(periodEnd)} />
            ) : null}
            {business.stripeCustomerId ? <BillingActions mode="portal" /> : null}
          </div>
        )}
      </section>


      <section className="space-y-3">
        <h2 className="text-lg font-semibold">{canSubscribe ? "Scegli il piano" : "Piani"}</h2>
        {locked ? (
          <p className="rounded-xl bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
            Ti sei registrato prima dell&apos;aumento: per te il prezzo resta {plans.monthly.label} al mese, o{" "}
            {plans.yearly.label} all&apos;anno.
          </p>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          {[plans.monthly, plans.yearly].map((plan) => (
            <div key={plan.id} className={`panel flex flex-col ${plan.id === "yearly" ? "ring-2 ring-cta" : ""}`}>
              <p className="flex items-center justify-between text-sm font-medium">
                {plan.id === "yearly" ? "Annuale" : "Mensile"}
                {plan.id === "yearly" ? (
                  <span className="rounded-full bg-cta px-2.5 py-0.5 text-xs text-white">
                    2 mesi gratis · risparmi {euro(plans.monthly.cents * 12 - plan.cents)}
                  </span>
                ) : null}
              </p>
              <p className="mt-2 text-3xl font-medium">
                {plan.label}
                <span className="text-base font-normal text-muted"> {plan.per}</span>
              </p>
              <p className="text-xs text-muted">
                {VAT_NOTE}
                {plan.id === "yearly" ? ` · ${euro(Math.round(plan.cents / 12))} al mese` : " · rinnovo mensile"}
              </p>
              {canSubscribe ? (
                <div className="mt-4">
                  <BillingActions mode="checkout" plan={plan.id} label={plan.id === "yearly" ? "Scegli l'annuale" : "Scegli il mensile"} />
                </div>
              ) : null}
            </div>
          ))}
        </div>
        <ul className="grid gap-2 pt-1 text-sm sm:grid-cols-2">
          {included.map((item) => (
            <li key={item} className="flex gap-2">
              <Check className="size-4 shrink-0 text-emerald-600" />
              {item}
            </li>
          ))}
        </ul>
        {canSubscribe && business.subscriptionStatus === "trialing" ? (
          <p className="text-xs text-muted">Se attivi durante la prova, il primo addebito parte alla fine dei {TRIAL_DAYS} giorni.</p>
        ) : null}
      </section>

      <section className="panel space-y-2 text-sm">
        <h2 className="text-lg font-semibold">Come funziona la disdetta</h2>
        <ul className="list-disc space-y-1 pl-5 text-slate-700">
          <li>Si disdice da qui, con un clic, in qualsiasi momento. Nessuna penale e nessun vincolo di durata.</li>
          <li>Il negozio resta attivo fino alla fine del periodo già pagato, mese o anno (o della prova); poi non ci sono altri addebiti.</li>
          <li>Fino a quella data puoi cambiare idea con «Annulla la disdetta».</li>
          <li>Dopo, il negozio è sospeso: le tessere restano nei telefoni e ripartono con tutti i timbri se ti riabboni.</li>
          <li>I dati restano {months} mesi per una eventuale riattivazione, poi vengono cancellati. Puoi cancellarli prima qui sotto.</li>
          <li>Fatture e ricevute sono in «Gestisci pagamento e fatture». I periodi già pagati non vengono rimborsati a frazioni.</li>
        </ul>
        <p className="text-muted">
          Dettagli nei <Link href="/termini" className="text-cta underline">Termini di servizio</Link>.
        </p>
      </section>

      {isOwner ? (
        <section className="panel space-y-3">
          <h2 className="text-lg font-semibold">I dati dei tuoi clienti</h2>
          <p className="text-sm text-muted">
            Sei il titolare del trattamento dei dati dei tuoi clienti; Bitora li tratta per tuo conto come responsabile.
            Ai clienti mostriamo la <Link href={`/c/${business.slug}/privacy`} className="text-cta underline">tua informativa</Link>,
            generata con i dati legali che hai inserito in «Tessera». I messaggi promozionali arrivano solo a chi ha dato il
            consenso.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="/api/dashboard/export" className="btn btn-ghost text-sm">
              <Download className="size-4" />
              Esporta i clienti (CSV)
            </a>
            <Link href="/dpa" className="btn btn-ghost text-sm">
              <FileText className="size-4" />
              Accordo sul trattamento dei dati
            </Link>
          </div>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Cancellazione</h2>
        <DangerZone businessName={business.name} isOwner={isOwner} />
      </section>
    </div>
  );
}
