import { redirect } from "next/navigation";
import { BusinessSwitcher } from "@/components/business-switcher";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { SiteHeader } from "@/components/site-header";
import { billingState } from "@/lib/billing";
import { resolveStaffContext } from "@/lib/business";
import { isPlatformAdmin } from "@/lib/admin";
import Link from "next/link";

const links = [
  { href: "/dashboard", label: "Panoramica", owner: false },
  { href: "/dashboard/tessera", label: "Tessera", owner: true },
  { href: "/dashboard/clienti", label: "Clienti", owner: false },
  { href: "/dashboard/qr", label: "QR da stampare", owner: false },
  { href: "/dashboard/team", label: "Staff", owner: true },
  { href: "/dashboard/abbonamento", label: "Abbonamento", owner: false },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const result = await resolveStaffContext();
  if (result.status === "anonymous") redirect("/accedi");
  const ctx = result.status === "ok" ? result.context : null;
  const user = ctx ? ctx.user : result.user;
  const billing = ctx ? billingState(ctx.business) : null;
  const showBanner = billing && (!billing.active || billing.tone !== "ok");

  return (
    <>
      <SiteHeader>
        {ctx ? <BusinessSwitcher items={ctx.memberships} activeId={ctx.business.id} /> : null}
        {user && isPlatformAdmin(user.email) ? (
          <Link href="/admin" className="rounded-full bg-slate-900 px-3 py-1 text-xs font-medium text-white">
            Admin
          </Link>
        ) : null}
        <span className="hidden text-muted lg:inline">{user?.name}</span>
        <LogoutButton />
      </SiteHeader>
      {ctx ? (
        <div className="no-print border-b border-line bg-white">
          <DashboardNav links={links.filter((link) => !link.owner || ctx.role === "owner").map(({ href, label }) => ({ href, label }))} />
        </div>
      ) : null}
      {showBanner && billing ? (
        <div className={`no-print px-4 py-2.5 text-center text-sm ${billing.active ? "bg-amber-50 text-amber-900" : "bg-red-50 text-red-800"}`}>
          {billing.label}
          {billing.active ? "" : ": il negozio è sospeso"} ·{" "}
          <Link href="/dashboard/abbonamento" className="font-medium underline">
            {billing.active ? "Attiva l'abbonamento" : "Rinnova ora"}
          </Link>
        </div>
      ) : null}
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
