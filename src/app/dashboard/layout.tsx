import { redirect } from "next/navigation";
import { BusinessSwitcher } from "@/components/business-switcher";
import { DashboardNav } from "@/components/dashboard-nav";
import { LogoutButton } from "@/components/logout-button";
import { SiteHeader } from "@/components/site-header";
import { resolveStaffContext } from "@/lib/business";

const links = [
  { href: "/dashboard", label: "Panoramica", owner: false },
  { href: "/dashboard/tessera", label: "Tessera", owner: true },
  { href: "/dashboard/clienti", label: "Clienti", owner: false },
  { href: "/dashboard/qr", label: "QR da stampare", owner: false },
  { href: "/dashboard/team", label: "Staff", owner: true },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const result = await resolveStaffContext();
  if (result.status === "anonymous") redirect("/accedi");
  const ctx = result.status === "ok" ? result.context : null;
  const user = ctx ? ctx.user : result.user;

  return (
    <>
      <SiteHeader>
        {ctx ? <BusinessSwitcher items={ctx.memberships} activeId={ctx.business.id} /> : null}
        <span className="hidden text-muted lg:inline">{user?.name}</span>
        <LogoutButton />
      </SiteHeader>
      {ctx ? (
        <div className="no-print border-b border-line bg-white">
          <DashboardNav links={links.filter((link) => !link.owner || ctx.role === "owner").map(({ href, label }) => ({ href, label }))} />
        </div>
      ) : null}
      <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
    </>
  );
}
