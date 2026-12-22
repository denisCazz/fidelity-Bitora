"use client";

import Link from "next/link";
import { Wordmark } from "@/components/wordmark";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, Menu, Store, UserRound, X } from "lucide-react";

const LINKS = [
  { href: "/negozi", label: "Per le aziende" },
  { href: "/negozi#prezzo", label: "Prezzo" },
  { href: "/attivita", label: "Dove usarla" },
];

const LOGINS = [
  { href: "/tessere", icon: UserRound, title: "Sono un cliente", text: "Le mie tessere, con un codice via email" },
  { href: "/accedi", icon: Store, title: "Ho un'attività", text: "Il pannello, con email e password" },
];

/** Barra delle pagine pubbliche: pagine, accesso (cliente o azienda) e registrazione. */
export function PublicHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState<"login" | "menu" | null>(null);
  const header = useRef<HTMLElement>(null);
  const loginButton = useRef<HTMLButtonElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!header.current?.contains(event.target as Node)) setOpen(null);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      (open === "login" ? loginButton : menuButton).current?.focus();
      setOpen(null);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(null);
  const logins = LOGINS.map((item) => (
    <Link key={item.href} href={item.href} onClick={close} className="flex items-start gap-3 rounded-xl p-3 hover:bg-slate-100">
      <item.icon className="mt-0.5 size-5 shrink-0 text-cta" />
      <span>
        <span className="block font-semibold">{item.title}</span>
        <span className="block text-sm text-muted">{item.text}</span>
      </span>
    </Link>
  ));

  return (
    <header ref={header} className="no-print sticky top-0 z-40 border-b border-line bg-white">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 min-[380px]:gap-2">
        <Link href="/" onClick={close} className="mr-auto flex shrink-0 items-center gap-2 lg:mr-8">
          <Wordmark className="text-xl min-[380px]:text-2xl" />
        </Link>

        <nav aria-label="Pagine" className="mr-auto hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className="rounded-full px-3 py-2 font-medium text-slate-700 hover:bg-slate-100 aria-[current=page]:text-cta"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="relative">
          <button
            ref={loginButton}
            type="button"
            aria-expanded={open === "login"}
            aria-controls="menu-accesso"
            onClick={() => setOpen(open === "login" ? null : "login")}
            className="btn gap-1 px-2 py-2 text-sm hover:bg-slate-100 min-[380px]:px-3 min-[380px]:text-base"
          >
            Accedi
            <ChevronDown className={`hidden size-4 min-[380px]:block transition-transform ${open === "login" ? "rotate-180" : ""}`} />
          </button>
          {open === "login" ? (
            <div id="menu-accesso" className="fixed inset-x-4 top-[4.25rem] rounded-2xl border border-line bg-white p-2 shadow-xl sm:absolute sm:inset-x-auto sm:top-full sm:right-0 sm:mt-2 sm:w-80">
              {logins}
            </div>
          ) : null}
        </div>
        <Link href="/registrati" onClick={close} className="btn btn-primary px-3 py-2 text-sm min-[380px]:px-4 min-[380px]:text-base">
          Registrati
        </Link>
        <button
          ref={menuButton}
          type="button"
          aria-label={open === "menu" ? "Chiudi il menu" : "Apri il menu"}
          aria-expanded={open === "menu"}
          aria-controls="menu-pagine"
          onClick={() => setOpen(open === "menu" ? null : "menu")}
          className="-mr-2 rounded-full p-2 hover:bg-slate-100 lg:hidden"
        >
          {open === "menu" ? <X className="size-6" /> : <Menu className="size-6" />}
        </button>
      </div>

      {open === "menu" ? (
        <nav id="menu-pagine" aria-label="Pagine" className="absolute inset-x-0 top-full border-b border-line bg-white px-4 pt-2 pb-5 shadow-xl lg:hidden">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={close}
              aria-current={pathname === link.href ? "page" : undefined}
              className="block border-b border-line py-3.5 text-xl font-bold tracking-tight aria-[current=page]:text-cta"
            >
              {link.label}
            </Link>
          ))}
          <p className="mt-5 px-3 text-sm font-medium text-muted">Accedi</p>
          {logins}
        </nav>
      ) : null}
    </header>
  );
}
