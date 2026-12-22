import { AdminBusinessActions } from "@/components/admin-business-actions";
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
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[960px] text-left text-sm">
          <thead className="border-b border-line bg-slate-50 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Negozio</th>
              <th className="px-4 py-3">Titolare</th>
              <th className="px-4 py-3">Creato</th>
              <th className="px-4 py-3">Tessera</th>
              <th className="px-4 py-3">Abbonamento</th>
              <th className="px-4 py-3 text-right">Clienti</th>
              <th className="px-4 py-3 text-right">Timbri 30gg</th>
              <th className="px-4 py-3">Azioni</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{row.name}</p>
                  <a href={`/c/${row.slug}`} target="_blank" rel="noreferrer" className="text-xs text-cta underline">/c/{row.slug}</a>
                </td>
                <td className="px-4 py-3">
                  {row.owners.map((owner) => (
                    <p key={owner.email} className="text-xs">
                      {owner.name}
                      <br />
                      <a href={`mailto:${owner.email}`} className="text-muted">{owner.email}</a>
                    </p>
                  ))}
                </td>
                <td className="px-4 py-3 text-xs text-muted">{date(row.createdAt)}</td>
                <td className="px-4 py-3 text-xs">{row.status === "published" ? "Pubblicata" : "Bozza"}</td>
                <td className="px-4 py-3">
                  <BillingBadge label={row.billing.label} tone={row.billing.tone} />
                  <p className="mt-1 text-xs text-muted">
                    {row.subscriptionStatus === "trialing" ? `Fine prova ${date(row.trialEndsAt)}` : null}
                    {row.currentPeriodEnd && row.subscriptionStatus !== "trialing" ? `Periodo fino al ${date(row.currentPeriodEnd)}` : null}
                    {row.planAmount ? ` · ${(row.planAmount / 100).toFixed(2).replace(".", ",")} € ${row.planInterval === "year" ? "/anno" : "/mese"}` : null}
                  </p>
                  {row.stripeCustomerId ? (
                    <a href={`https://dashboard.stripe.com/customers/${row.stripeCustomerId}`} target="_blank" rel="noreferrer" className="text-xs text-cta underline">
                      Stripe
                    </a>
                  ) : null}
                </td>
                <td className="px-4 py-3 text-right tabular-nums">{row.customers}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.stamps30}</td>
                <td className="px-4 py-3"><AdminBusinessActions id={row.id} status={row.subscriptionStatus} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
