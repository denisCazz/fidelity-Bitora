import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { SiteHeader } from "@/components/site-header";
import { requireBusiness } from "@/lib/session";

const links = [
  { href: "/dashboard", label: "Panoramica" },
  { href: "/dashboard/tessera", label: "Tessera" },
  { href: "/dashboard/clienti", label: "Clienti" },
  { href: "/dashboard/qr", label: "QR da stampare" },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const business = await requireBusiness();
  return (
    <>
      <SiteHeader>
        <span className="hidden text-muted sm:inline">{business.name}</span>
        <LogoutButton />
      </SiteHeader>
      <div className="no-print border-b border-line bg-white">
        <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 text-sm">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="shrink-0 px-3 py-3 text-muted hover:text-slate-900">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
