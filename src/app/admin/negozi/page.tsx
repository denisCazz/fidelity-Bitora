import { AdminBusinessActions } from "@/components/admin-business-actions";
import { AdminDelete } from "@/components/admin-delete";
import { BillingBadge } from "@/components/admin-stat";
import { adminBusinesses } from "@/lib/admin-data";
import { billingState } from "@/lib/billing";
import { formatRomeDate } from "@/lib/time";

const date = (value: Date | null) => (value ? formatRomeDate(value, { day: "numeric", month: "short", year: "2-digit" }) : "—");

export default async function AdminBusinessesPage() {
  const rows = (await adminBusinesses()).map((row) => ({ ...row, billing: billingState(row) }));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Negozi e pagamenti</h1>
        <p className="mt-1 text-muted">{rows.length} negozi. Gli abbonamenti pagati si gestiscono anche dalla dashboard di Stripe.</p>
      </div>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
        {rows.length === 0 ? <li className="p-4 text-muted">Nessun negozio.</li> : null}
        {rows.map((row) => (
          <li key={row.id} className="grid gap-4 p-4 lg:grid-cols-[1.2fr_1.2fr_1fr_14rem] lg:items-start">
            <div className="min-w-0">
              <p className="text-lg leading-tight font-semibold break-words">{row.name}</p>
              <a href={`/c/${row.slug}`} target="_blank" rel="noreferrer" className="text-sm break-all text-cta underline">/c/{row.slug}</a>
              <p className="mt-1 text-sm text-muted">
                {row.status === "published" ? "Pubblicata" : "Bozza"}, creato il {date(row.createdAt)}
              </p>
            </div>
            <div className="min-w-0 text-sm">
              {row.owners.map((owner) => (
                <p key={owner.email} className="break-words">
                  {owner.name}
                  <a href={`mailto:${owner.email}`} className="block break-all text-muted">{owner.email}</a>
                </p>
              ))}
              <p className="mt-1">
                {row.customers === 1 ? "1 cliente" : `${row.customers} clienti`}, {row.stamps30} timbri in 30 giorni
              </p>
            </div>
            <div className="text-sm">
              <BillingBadge label={row.billing.label} tone={row.billing.tone} />
              <p className="mt-1 text-muted">
                {row.subscriptionStatus === "trialing" ? `Fine prova ${date(row.trialEndsAt)}` : null}
                {row.currentPeriodEnd && row.subscriptionStatus !== "trialing" ? `Periodo fino al ${date(row.currentPeriodEnd)}` : null}
              </p>
              {row.planAmount ? (
                <p className="text-muted">
                  {(row.planAmount / 100).toFixed(2).replace(".", ",")} € {row.planInterval === "year" ? "all'anno" : "al mese"}
                </p>
              ) : null}
              {row.stripeCustomerId ? (
                <a href={`https://dashboard.stripe.com/customers/${row.stripeCustomerId}`} target="_blank" rel="noreferrer" className="text-cta underline">
                  Apri su Stripe
                </a>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <AdminBusinessActions id={row.id} status={row.subscriptionStatus} />
              <AdminDelete
                endpoint={`/api/admin/businesses/${row.id}`}
                name={row.name}
                details={[
                  `Si cancellano la pagina, il QR e ${row.customers === 1 ? "1 tessera" : `${row.customers} tessere`} dei clienti con i timbri.`,
                  ...(row.stripeSubscriptionId ? ["L'abbonamento su Stripe viene chiuso subito."] : []),
                  "Gli account di titolare e clienti restano.",
                ]}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
