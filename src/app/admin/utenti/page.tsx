import { AdminDelete } from "@/components/admin-delete";
import { isPlatformAdmin } from "@/lib/admin";
import { adminUsers } from "@/lib/admin-data";
import { formatRomeDate } from "@/lib/time";

export default async function AdminUsersPage() {
  const rows = await adminUsers();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Utenti dei negozi</h1>
        <p className="mt-1 text-muted">Titolari e staff che accedono ai pannelli ({rows.length}).</p>
      </div>
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
        {rows.map((row) => {
          const alone = row.memberships.filter((item) => item.soleOwner);
          return (
            <li key={row.id} className="grid gap-3 p-4 lg:grid-cols-[1.2fr_1fr_7rem_8rem] lg:items-center">
              <div className="min-w-0">
                <p className="font-semibold break-words">{row.name}</p>
                <a href={`mailto:${row.email}`} className="text-sm break-all text-muted">{row.email}</a>
              </div>
              <div className="text-sm">
                {row.memberships.length === 0 ? <span className="text-muted">Nessun negozio</span> : null}
                {row.memberships.map((item) => (
                  <p key={item.slug}>
                    {item.name} <span className="text-muted">({item.role === "owner" ? "titolare" : "cassa"})</span>
                  </p>
                ))}
              </div>
              <p className="text-sm text-muted">
                <span className="lg:hidden">Registrato il </span>
                {formatRomeDate(row.createdAt, { dateStyle: "short" })}
              </p>
              <div className="lg:justify-self-end">
                {isPlatformAdmin(row.email) ? (
                  <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">Admin</span>
                ) : (
                  <AdminDelete
                    endpoint={`/api/admin/users/${row.id}`}
                    name={row.name}
                    details={[
                      "L'utente non potrà più entrare nel pannello.",
                      ...alone.map((item) => `Si cancella anche il negozio ${item.name}, con le tessere dei clienti e l'eventuale abbonamento.`),
                    ]}
                  />
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
