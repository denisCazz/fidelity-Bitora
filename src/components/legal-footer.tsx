import Link from "next/link";
import { COMPANY } from "@/lib/legal";

const links = [
  { href: "/attivita", label: "Attività aderenti" },
  { href: "/privacy", label: "Privacy" },
  { href: "/cookie", label: "Cookie" },
  { href: "/termini", label: "Termini di servizio" },
  { href: "/dpa", label: "Accordo trattamento dati" },
];

/** Piè di pagina con i documenti legali, su tutte le pagine pubbliche. */
export function LegalFooter({ className = "" }: { className?: string }) {
  return (
    <footer className={`no-print border-t border-line py-8 text-center text-sm text-muted ${className}`}>
      <nav className="flex flex-wrap justify-center gap-x-5 gap-y-2">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="hover:text-slate-900 hover:underline">
            {link.label}
          </Link>
        ))}
        <a href={`mailto:${COMPANY.email}`} className="hover:text-slate-900 hover:underline">
          Contatti
        </a>
      </nav>
      <p className="mt-3 text-xs">
        Fidelity by{" "}
        <a href={COMPANY.site} className="font-medium text-slate-800">
          Bitora
        </a>{" "}
        · {COMPANY.holder} · P.IVA {COMPANY.vat} · {COMPANY.city}
      </p>
    </footer>
  );
}
