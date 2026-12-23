import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AcceptTerms } from "@/components/accept-terms";
import { LegalFooter } from "@/components/legal-footer";
import { SiteHeader } from "@/components/site-header";
import { currentUserId } from "@/lib/user-session";
import { getUser } from "@/lib/business";
import { LEGAL_VERSION } from "@/lib/legal";

export const metadata: Metadata = { title: "Termini aggiornati", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function AcceptTermsPage({ searchParams }: PageProps<"/accetta-termini">) {
  const { next } = await searchParams;
  const target = typeof next === "string" && next.startsWith("/") ? next : "/dashboard";
  const id = await currentUserId();
  const user = id ? await getUser(id) : null;
  if (!user) redirect("/accedi");
  if (user.termsVersion === LEGAL_VERSION) redirect(target);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-lg space-y-6 px-4 py-14">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Prima di continuare</h1>
          <p className="mt-2 text-muted">
            Abbiamo pubblicato i Termini di servizio, l&apos;Accordo sul trattamento dei dati dei tuoi clienti e
            l&apos;Informativa privacy. In sintesi: prova gratuita, abbonamento mensile disdicibile quando vuoi, i dati dei
            clienti restano tuoi e li tratti tu come titolare.
          </p>
        </div>
        <AcceptTerms next={target} />
      </main>
      <LegalFooter />
    </>
  );
}
