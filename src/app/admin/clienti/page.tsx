import { Search } from "lucide-react";
import { AdminDelete } from "@/components/admin-delete";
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
      <ul className="divide-y divide-line rounded-2xl border border-line bg-white">
        {rows.length === 0 ? <li className="p-4 text-muted">Nessun cliente{query ? " trovato" : ""}.</li> : null}
        {rows.map((row) => (
          <li key={row.id} className="grid gap-3 p-4 lg:grid-cols-[1.4fr_1fr_8rem_8rem] lg:items-center">
            <div className="min-w-0">
              <p className="font-semibold break-words">{row.firstName} {row.lastName}</p>
              <a href={`mailto:${row.email}`} className="block text-sm break-all text-muted">{row.email}</a>
              {row.phone ? <a href={`tel:${row.phone}`} className="text-sm text-muted">{row.phone}</a> : null}
            </div>
            <div className="text-sm">
              <p>{row.cardCount > 0 ? row.cards : <span className="text-muted">Nessuna tessera</span>}</p>
              {row.cardCount > 0 ? <p className="text-muted">{row.stamps === 1 ? "1 timbro" : `${row.stamps} timbri`}</p> : null}
            </div>
            <p className="text-sm text-muted">
              <span className="lg:hidden">Iscritto il </span>
              {formatRomeDate(row.createdAt, { dateStyle: "short", timeStyle: "short" })}
            </p>
            <div className="lg:justify-self-end">
              <AdminDelete
                endpoint={`/api/admin/customers/${row.id}`}
                name={`${row.firstName} ${row.lastName}`}
                details={[
                  "Si cancella l'account cliente.",
                  row.cardCount > 0
                    ? `Si cancellano ${row.cardCount === 1 ? "la sua tessera" : `le sue ${row.cardCount} tessere`} con i timbri (${row.cards}).`
                    : "Non ha tessere.",
                ]}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
