import Link from "next/link";
import { Store, UserRound } from "lucide-react";
import { SiteHeader } from "@/components/site-header";

/**
 * Intestazione pubblica con due soli ingressi, ben distinti:
 * «Area clienti» (le mie tessere) e «Area negozi» (pannello).
 */
export function PublicHeader({ current }: { current?: "clienti" | "negozi" }) {
  const cls = (active: boolean, primary: boolean) =>
    `btn px-3 py-2 text-sm sm:px-4 ${primary ? "btn-primary" : "btn-ghost"} ${active ? "ring-2 ring-cta/30" : ""}`;
  return (
    <SiteHeader>
      <Link href="/tessere" className={cls(current === "clienti", false)}>
        <UserRound className="size-4" />
        <span className="sm:hidden">Clienti</span>
        <span className="hidden sm:inline">Area clienti</span>
      </Link>
      <Link href="/negozi" className={cls(current === "negozi", true)}>
        <Store className="size-4" />
        <span className="sm:hidden">Negozi</span>
        <span className="hidden sm:inline">Area negozi</span>
      </Link>
    </SiteHeader>
  );
}
