import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardShell, type ShellLink } from "@/components/dashboard-shell";
import { isPlatformAdmin } from "@/lib/admin";
import { billingState } from "@/lib/billing";
import { resolveStaffContext } from "@/lib/business";

const LINKS: (ShellLink & { owner: boolean })[] = [
  { href: "/dashboard", label: "Home", icon: "home", hint: "Numeri e primi passi", owner: false },
  { href: "/dashboard/clienti", label: "Clienti", icon: "customers", hint: "Timbri, premi, messaggi", owner: false },
  { href: "/dashboard/qr", label: "QR", icon: "qr", hint: "Poster da appendere", owner: false },
  { href: "/dashboard/tessera", label: "Tessera", icon: "card", hint: "Grafica, premio, campi", owner: true },
  { href: "/dashboard/team", label: "Staff", icon: "team", hint: "Chi accede al pannello", owner: true },
  { href: "/dashboard/abbonamento", label: "Abbonamento", icon: "billing", hint: "Prova e pagamenti", owner: false },
];

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const result = await resolveStaffContext();
  if (result.status === "anonymous") redirect("/accedi");
  const ctx = result.status === "ok" ? result.context : null;
  const user = ctx ? ctx.user : result.user;
  const billing = ctx ? billingState(ctx.business) : null;
  const showBanner = billing && (!billing.active || billing.tone !== "ok");

  return (
    <DashboardShell
      links={ctx ? LINKS.filter((link) => !link.owner || ctx.role === "owner").map((link) => ({ href: link.href, label: link.label, icon: link.icon, hint: link.hint })) : []}
      shops={ctx?.memberships ?? result.memberships ?? []}
      activeId={ctx?.business.id ?? null}
      userName={user?.name ?? ""}
      isAdmin={Boolean(user && isPlatformAdmin(user.email))}
    >
      {showBanner && billing ? (
        <div className={`no-print mb-6 rounded-xl px-4 py-2.5 text-sm ${billing.active ? "bg-amber-50 text-amber-900" : "bg-red-50 text-red-800"}`}>
          {billing.label}
          {billing.active ? "" : ": il negozio è sospeso"} ·{" "}
          <Link href="/dashboard/abbonamento" className="font-medium underline">
            {billing.active ? "Attiva l'abbonamento" : "Rinnova ora"}
          </Link>
        </div>
      ) : null}
      {children}
    </DashboardShell>
  );
}
