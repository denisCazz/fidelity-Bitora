import type { Metadata } from "next";
import Link from "next/link";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { SiteHeader } from "@/components/site-header";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin";
import { LEGAL_VERSION } from "@/lib/legal";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

const links = [
  { href: "/admin", label: "Panoramica" },
  { href: "/admin/negozi", label: "Negozi e pagamenti" },
  { href: "/admin/clienti", label: "Clienti" },
  { href: "/admin/utenti", label: "Utenti negozi" },
];

/** Pannello della piattaforma: solo per gli amministratori Bitora. */
export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  if (user.termsVersion !== LEGAL_VERSION) redirect("/accetta-termini?next=/admin");
  return (
    <>
      <SiteHeader>
        <span className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">Admin</span>
        <Link href="/dashboard" className="hidden text-muted hover:text-slate-900 sm:inline">
          Pannello negozi
        </Link>
        <span className="hidden text-muted lg:inline">{user.name}</span>
        <LogoutButton />
      </SiteHeader>
      <div className="no-print border-b border-line bg-white">
        <DashboardNav links={links} exact="/admin" />
      </div>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
