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
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line bg-slate-50 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Persona</th>
              <th className="px-4 py-3">Negozi</th>
              <th className="px-4 py-3">Registrato</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-muted">{row.email}</p>
                </td>
                <td className="px-4 py-3 text-xs">
                  {row.memberships.length === 0 ? <span className="text-muted">nessuno</span> : null}
                  {row.memberships.map((m) => (
                    <p key={m.slug}>
                      {m.name} <span className="text-muted">({m.role === "owner" ? "titolare" : "cassa"})</span>
                    </p>
                  ))}
                </td>
                <td className="px-4 py-3 text-xs text-muted">{formatRomeDate(row.createdAt, { dateStyle: "short" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
