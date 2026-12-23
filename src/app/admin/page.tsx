import Link from "next/link";
import { count, gte } from "drizzle-orm";
import { AdminStat, BillingBadge } from "@/components/admin-stat";
import { adminBusinesses, adminCustomers, signupsByDay } from "@/lib/admin-data";
import { billingState, monthlyValueCents } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { customers, loyaltyCards, loyaltyStamps, users } from "@/lib/db/schema";
import { stripeStatus } from "@/lib/stripe-setup";
import { addMinutes, formatRomeDate } from "@/lib/time";

const euro = (cents: number) => new Intl.NumberFormat("it-IT", { style: "currency", currency: "EUR" }).format(cents / 100);
const when = (date: Date) => formatRomeDate(date, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default async function AdminOverview() {
  const db = getDb();
  const week = addMinutes(new Date(), -7 * 24 * 60);
  const month = addMinutes(new Date(), -30 * 24 * 60);
  const [stripeInfo, all, latestCustomers, days, [cust], [cust7], [cust30], [cards], [stamps30], [staff]] = await Promise.all([
    stripeStatus(),
    adminBusinesses(),
    adminCustomers(""),
    signupsByDay(14),
    db.select({ n: count() }).from(customers),
    db.select({ n: count() }).from(customers).where(gte(customers.createdAt, week)),
    db.select({ n: count() }).from(customers).where(gte(customers.createdAt, month)),
    db.select({ n: count() }).from(loyaltyCards),
    db.select({ n: count() }).from(loyaltyStamps).where(gte(loyaltyStamps.createdAt, month)),
    db.select({ n: count() }).from(users),
  ]);

  const withState = all.map((business) => ({ ...business, billing: billingState(business) }));
  const paying = withState.filter((b) => b.subscriptionStatus === "active" || b.subscriptionStatus === "past_due");
  const trialing = withState.filter((b) => b.subscriptionStatus === "trialing" && b.billing.active);
  const expired = withState.filter((b) => !b.billing.active);
  const free = withState.filter((b) => b.subscriptionStatus === "free");
  const newBiz7 = withState.filter((b) => b.createdAt >= week).length;
  const max = Math.max(1, ...days.map((d) => Math.max(d.businesses, d.customers)));

  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-bold tracking-tight">Panoramica piattaforma</h1>

      <section className="panel flex flex-wrap items-center gap-x-6 gap-y-2 text-sm">
        <span className="font-medium">Stripe</span>
        {!stripeInfo.configured ? (
          <span className="text-amber-700">Non collegato: manca STRIPE_SECRET_KEY su Coolify</span>
        ) : "error" in stripeInfo && stripeInfo.error ? (
          <span className="text-red-700">Errore: {stripeInfo.error}</span>
        ) : "account" in stripeInfo ? (
          <>
            <span>Account: {stripeInfo.account}</span>
            <span className={stripeInfo.mode === "live" ? "text-emerald-700" : "text-amber-700"}>
              {stripeInfo.mode === "live" ? "Pagamenti reali" : "Modalità test"}
            </span>
            <span className={stripeInfo.webhook ? "text-emerald-700" : "text-red-700"}>
              Webhook {stripeInfo.webhook ? "attivo" : "non configurato"}
            </span>
            {stripeInfo.chargesEnabled === false ? <span className="text-red-700">Incassi non ancora abilitati su Stripe</span> : null}
          </>
        ) : null}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted">Negozi e pagamenti</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <AdminStat label="Negozi" value={all.length} hint={`${newBiz7} nuovi in 7 giorni`} />
          <AdminStat label="Paganti" value={paying.length} hint={`${paying.filter((b) => b.subscriptionStatus === "past_due").length} con pagamento non riuscito`} />
          <AdminStat label="In prova" value={trialing.length} />
          <AdminStat label="Scaduti / sospesi" value={expired.length} hint={free.length ? `${free.length} gratuiti` : undefined} />
          <AdminStat
            label="Ricavo mensile"
            value={euro(paying.reduce((sum, b) => sum + monthlyValueCents(b.planAmount, b.planInterval), 0))}
            hint={`IVA inclusa · ${paying.filter((b) => b.planInterval === "year").length} annuali`}
          />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-medium uppercase tracking-wide text-muted">Clienti</h2>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          <AdminStat label="Clienti" value={Number(cust.n)} />
          <AdminStat label="Nuovi in 7 giorni" value={Number(cust7.n)} />
          <AdminStat label="Nuovi in 30 giorni" value={Number(cust30.n)} />
          <AdminStat label="Tessere emesse" value={Number(cards.n)} />
          <AdminStat label="Timbri in 30 giorni" value={Number(stamps30.n)} hint={`${Number(staff.n)} utenti nei pannelli`} />
        </div>
      </section>

      <section className="panel">
        <h2 className="font-medium">Iscrizioni ultimi 14 giorni</h2>
        <div className="mt-4 flex h-40 items-end gap-1.5" role="img" aria-label="Nuovi negozi e nuovi clienti per giorno">
          {days.map((d) => (
            <div key={d.day} className="flex flex-1 flex-col items-center gap-1" title={`${d.day}: ${d.businesses} negozi, ${d.customers} clienti`}>
              <div className="flex h-32 w-full items-end justify-center gap-0.5">
                <span className="w-1/2 max-w-3 rounded-t bg-slate-800" style={{ height: `${(d.businesses / max) * 100}%` }} />
                <span className="w-1/2 max-w-3 rounded-t bg-sky-500" style={{ height: `${(d.customers / max) * 100}%` }} />
              </div>
              <span className="text-[10px] text-muted">{d.day.slice(8)}</span>
            </div>
          ))}
        </div>
        <p className="mt-2 flex gap-4 text-xs text-muted">
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-slate-800" /> Negozi</span>
          <span className="flex items-center gap-1"><span className="size-2.5 rounded-sm bg-sky-500" /> Clienti</span>
        </p>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Ultimi negozi</h2>
            <Link href="/admin/negozi" className="text-sm text-cta underline">Tutti</Link>
          </div>
          <ul className="mt-3 divide-y divide-line text-sm">
            {withState.slice(0, 8).map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{b.name}</p>
                  <p className="truncate text-xs text-muted">{b.owners[0]?.email ?? "—"} · {when(b.createdAt)}</p>
                </div>
                <BillingBadge label={b.billing.label} tone={b.billing.tone} />
              </li>
            ))}
          </ul>
        </section>
        <section className="panel min-w-0">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Ultimi clienti</h2>
            <Link href="/admin/clienti" className="text-sm text-cta underline">Tutti</Link>
          </div>
          <ul className="mt-3 divide-y divide-line text-sm">
            {latestCustomers.slice(0, 8).map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-3 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium">{c.firstName} {c.lastName}</p>
                  <p className="truncate text-xs text-muted">{c.email} · {c.cards ?? "nessuna tessera"}</p>
                </div>
                <span className="shrink-0 text-xs text-muted">{when(c.createdAt)}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
