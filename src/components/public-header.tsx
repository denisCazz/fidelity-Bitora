import Link from "next/link";
import { SiteHeader } from "@/components/site-header";

/** Intestazione pubblica: due ingressi ben distinti, clienti e negozi. */
export function PublicHeader({ current }: { current?: "clienti" | "negozi" }) {
  const item = (active: boolean) =>
    `hidden rounded-full px-3 py-2 sm:inline ${active ? "bg-slate-100 font-medium text-slate-900" : "text-muted hover:text-slate-900"}`;
  return (
    <SiteHeader>
      <Link href="/tessere" className={item(current === "clienti")}>
        Area clienti
      </Link>
      <Link href="/negozi" className={item(current === "negozi")}>
        Per i negozi
      </Link>
      {/* Su mobile i due ingressi ben distinti: clienti e negozi. */}
      <Link href="/tessere" className="btn btn-ghost px-3 py-2 text-sm sm:hidden">
        Clienti
      </Link>
      <Link href="/accedi" className="btn btn-primary px-3 py-2 text-sm sm:hidden">
        Negozi
      </Link>
      <Link href="/accedi" className="btn btn-ghost hidden px-4 py-2 text-sm sm:inline-flex">
        Accesso negozi
      </Link>
      <Link href="/registrati" className="btn btn-primary hidden px-4 py-2 text-sm sm:inline-flex">
        Prova gratis
      </Link>
    </SiteHeader>
  );
}
