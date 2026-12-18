import { LegalFooter } from "@/components/legal-footer";
import type { CardDesign } from "@/lib/card-design";

/**
 * Pagine del cliente: fascia superiore nei colori del negozio e contenuto che
 * la sovrappone, su fondo chiaro a tutta altezza.
 */
export function BrandShell({
  design,
  header,
  children,
}: {
  design: CardDesign;
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-dvh bg-slate-50">
      <div
        className="px-4 pt-6 pb-28"
        style={{
          color: design.foregroundColor,
          background: `radial-gradient(120% 90% at 50% 0%, ${design.accentColor}40 0%, transparent 60%), ${design.backgroundColor}`,
        }}
      >
        <div className="mx-auto max-w-md">{header}</div>
      </div>
      <main className="mx-auto -mt-24 max-w-md space-y-6 px-4 pb-12">{children}</main>
      <LegalFooter />
    </div>
  );
}
