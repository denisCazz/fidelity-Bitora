import { Search } from "lucide-react";
import { adminCustomers } from "@/lib/admin-data";
import { formatRomeDate } from "@/lib/time";

export default async function AdminCustomersPage({ searchParams }: PageProps<"/admin/clienti">) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const rows = await adminCustomers(query);
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Clienti</h1>
          <p className="mt-1 text-muted">{rows.length}{rows.length === 500 ? "+" : ""} account cliente{query ? ` per «${query}»` : ""}.</p>
        </div>
        <form className="relative w-full sm:w-80">
          <Search className="absolute top-3 left-3 size-4 text-muted" />
          <input name="q" defaultValue={query} placeholder="Cerca nome, email, telefono" className="input pl-9" />
        </form>
      </div>
      <div className="overflow-x-auto rounded-2xl border border-line bg-white">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="border-b border-line bg-slate-50 text-xs uppercase tracking-wide text-muted">
            <tr>
              <th className="px-4 py-3">Cliente</th>
              <th className="px-4 py-3">Contatti</th>
              <th className="px-4 py-3">Tessere</th>
              <th className="px-4 py-3 text-right">Timbri</th>
              <th className="px-4 py-3">Iscritto</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {rows.map((row) => (
              <tr key={row.id}>
                <td className="px-4 py-3 font-medium">{row.firstName} {row.lastName}</td>
                <td className="px-4 py-3 text-xs">
                  {row.email}
                  {row.phone ? <><br /><span className="text-muted">{row.phone}</span></> : null}
                </td>
                <td className="px-4 py-3 text-xs">{row.cardCount > 0 ? `${row.cardCount} · ${row.cards}` : <span className="text-muted">nessuna</span>}</td>
                <td className="px-4 py-3 text-right tabular-nums">{row.stamps}</td>
                <td className="px-4 py-3 text-xs text-muted">{formatRomeDate(row.createdAt, { dateStyle: "short", timeStyle: "short" })}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
