"use client";

import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Palette,
  Plus,
  QrCode,
  ScanLine,
  ShieldCheck,
  Store,
  UserCog,
  Users,
  X,
} from "lucide-react";

const ICONS = {
  home: LayoutDashboard,
  card: Palette,
  customers: Users,
  cash: ScanLine,
  qr: QrCode,
  team: UserCog,
  billing: CreditCard,
} as const;

export type ShellLink = { href: string; label: string; icon: keyof typeof ICONS; hint: string };
type Shop = { businessId: string; name: string; role: "owner" | "staff" };

/**
 * Struttura del pannello: barra laterale su computer; su telefono barra in alto
 * con il negozio e barra in basso con le voci principali + «Altro».
 */
export function DashboardShell({
  links,
  shops,
  activeId,
  userName,
  isAdmin,
  children,
}: {
  links: ShellLink[];
  shops: Shop[];
  activeId: string | null;
  userName: string;
  isAdmin: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [moreOpen, setMoreOpen] = useState(false);
  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname.startsWith(href));
  const active = shops.find((shop) => shop.businessId === activeId);
  // In basso su telefono: 4 voci, il resto in «Altro».
  const primary = links.filter((link) => ["home", "customers", "cash", "card", "qr"].includes(link.icon)).slice(0, 4);
  const secondary = links.filter((link) => !primary.includes(link));

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  async function switchShop(value: string) {
    setMoreOpen(false);
    if (value === "__new") {
      router.push("/dashboard/nuovo");
      return;
    }
    await fetch("/api/dashboard/switch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ businessId: value }),
    });
    router.push("/dashboard");
    router.refresh();
  }

  const shopPicker = (
    <label className="block">
      <span className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-muted">
        <Store className="size-3.5" /> Negozio
      </span>
      <select
        value={activeId ?? ""}
        onChange={(event) => switchShop(event.target.value)}
        className="w-full truncate rounded-xl border border-line bg-white px-3 py-2 text-sm"
      >
        {shops.map((shop) => (
          <option key={shop.businessId} value={shop.businessId}>
            {shop.name}
            {shop.role === "staff" ? " (cassa)" : ""}
          </option>
        ))}
        <option value="__new">+ Aggiungi un negozio…</option>
      </select>
    </label>
  );

  const footerLinks = (
    <div className="space-y-1 border-t border-line pt-3">
      {isAdmin ? (
        <Link href="/admin" className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-slate-100">
          <ShieldCheck className="size-5 text-slate-500" /> Admin piattaforma
        </Link>
      ) : null}
      <button type="button" onClick={logout} className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-100">
        <LogOut className="size-5 text-slate-500" /> Esci
        <span className="ml-auto truncate text-xs text-muted">{userName}</span>
      </button>
      <p className="flex flex-wrap gap-x-3 gap-y-1 px-3 pt-2 text-[11px] text-muted">
        <a href="/termini" className="hover:underline">Termini</a>
        <a href="/privacy" className="hover:underline">Privacy</a>
        <a href="/dpa" className="hover:underline">DPA</a>
        <a href="/cookie" className="hover:underline">Cookie</a>
      </p>
    </div>
  );

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      {/* Computer: barra laterale */}
      <aside className="no-print sticky top-0 hidden h-dvh flex-col gap-5 border-r border-line bg-white p-4 lg:flex">
        <Link href="/dashboard" className="flex items-center gap-2 px-1">
          <Wordmark />
        </Link>
        {shops.length > 0 ? shopPicker : null}
        <nav className="flex-1 space-y-1">
          {links.map((link) => {
            const Icon = ICONS[link.icon];
            const current = isActive(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={current ? "page" : undefined}
                className={`group flex items-start gap-3 rounded-xl px-3 py-2 ${current ? "bg-cta-soft text-cta" : "hover:bg-slate-100"}`}
              >
                <Icon className={`mt-0.5 size-5 shrink-0 ${current ? "text-cta" : "text-slate-500"}`} />
                <span>
                  <span className="block text-sm font-medium">{link.label}</span>
                  <span className="block text-xs text-muted">{link.hint}</span>
                </span>
              </Link>
            );
          })}
        </nav>
        {footerLinks}
      </aside>

      {/* Telefono: barra in alto con il negozio */}
      <header className="no-print sticky top-0 z-20 flex h-14 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
        <Wordmark className="text-xl" />
        <button type="button" onClick={() => setMoreOpen(true)} className="flex min-w-0 flex-1 items-center gap-1.5 text-left">
          <Store className="size-4 shrink-0 text-muted" />
          <span className="truncate text-sm font-medium">{active?.name ?? "Fidelity"}</span>
        </button>
        <button type="button" aria-label="Menu" onClick={() => setMoreOpen(true)} className="rounded-full p-2 hover:bg-slate-100">
          <Menu className="size-5" />
        </button>
      </header>

      <main className="mx-auto w-full max-w-5xl px-4 pt-6 pb-28 lg:px-8 lg:py-10">{children}</main>

      {/* Telefono: barra in basso */}
      {primary.length > 0 ? (
        <nav className="no-print fixed inset-x-0 bottom-0 z-20 grid border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" style={{ gridTemplateColumns: `repeat(${primary.length + 1}, minmax(0, 1fr))` }}>
          {primary.map((link) => {
            const Icon = ICONS[link.icon];
            const current = isActive(link.href);
            return (
              <Link key={link.href} href={link.href} className={`flex flex-col items-center gap-0.5 py-2 text-[11px] ${current ? "text-cta" : "text-slate-500"}`}>
                {link.icon === "cash" ? (
                  <span className="-mt-6 grid size-12 place-items-center rounded-full bg-cta text-white shadow-lg ring-4 ring-white">
                    <Icon className="size-6" />
                  </span>
                ) : (
                  <Icon className="size-6" />
                )}
                {link.label}
              </Link>
            );
          })}
          <button type="button" onClick={() => setMoreOpen(true)} className="flex flex-col items-center gap-0.5 py-2 text-[11px] text-slate-500">
            <Menu className="size-6" />
            Altro
          </button>
        </nav>
      ) : null}

      {/* Telefono: menu «Altro» */}
      {moreOpen ? (
        <div className="fixed inset-0 z-30 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" aria-label="Chiudi" className="absolute inset-0 bg-slate-900/40" onClick={() => setMoreOpen(false)} />
          <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] space-y-4 overflow-y-auto rounded-t-3xl bg-white p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between">
              <p className="text-lg font-medium">Menu</p>
              <button type="button" aria-label="Chiudi" onClick={() => setMoreOpen(false)} className="rounded-full p-2 hover:bg-slate-100">
                <X className="size-5" />
              </button>
            </div>
            {shops.length > 0 ? shopPicker : null}
            <nav className="space-y-1">
              {[...secondary, ...primary].map((link) => {
                const Icon = ICONS[link.icon];
                return (
                  <Link key={link.href} href={link.href} onClick={() => setMoreOpen(false)} className="flex items-start gap-3 rounded-xl px-3 py-2 hover:bg-slate-100">
                    <Icon className="mt-0.5 size-5 shrink-0 text-slate-500" />
                    <span>
                      <span className="block text-sm font-medium">{link.label}</span>
                      <span className="block text-xs text-muted">{link.hint}</span>
                    </span>
                  </Link>
                );
              })}
              <Link href="/dashboard/nuovo" onClick={() => setMoreOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2 text-sm hover:bg-slate-100">
                <Plus className="size-5 text-slate-500" /> Aggiungi un negozio
              </Link>
            </nav>
            {footerLinks}
          </div>
        </div>
      ) : null}
    </div>
  );
}
