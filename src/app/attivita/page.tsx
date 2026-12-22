import type { Metadata } from "next";
import Link from "next/link";
import { DirectoryList } from "@/components/directory-list";
import { JsonLd } from "@/components/json-ld";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { TRIAL_DAYS } from "@/lib/billing";
import { appUrl } from "@/lib/config";
import { listedBusinesses } from "@/lib/directory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Attività con la tessera fedeltà",
  description:
    "Bar, parrucchieri, negozi e botteghe con la tessera fedeltà digitale Fidelity by Bitora: scopri dove raccogliere timbri e premi.",
  alternates: { canonical: "/attivita" },
  openGraph: { url: "/attivita", title: "Attività con la tessera fedeltà Fidelity by Bitora" },
};

export default async function DirectoryPage() {
  const entries = await listedBusinesses();
  const base = appUrl();

  return (
    <>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ItemList",
          name: "Attività con Fidelity by Bitora",
          itemListElement: entries.map((entry, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: {
              "@type": "LocalBusiness",
              name: entry.name,
              url: `${base}/c/${entry.slug}`,
              ...(entry.address ? { address: entry.address } : {}),
              ...(entry.hasLogo ? { logo: `${base}/api/logo/${entry.id}` } : {}),
            },
          })),
        }}
      />
      <PublicHeader current="clienti" />
      <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:py-16">
        <div className="max-w-2xl">
          <p className="text-sm font-medium uppercase tracking-widest text-cta">Attività aderenti</p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight tracking-tight sm:text-5xl">Dove raccogliere timbri e premi</h1>
          <p className="mt-4 text-lg text-slate-600">
            Le attività che usano la tessera fedeltà Fidelity by Bitora. Apri la scheda, inquadra il QR in negozio e con un solo
            account ritrovi tutte le tue tessere in «Le mie tessere».
          </p>
        </div>

        {entries.length > 0 ? (
          <DirectoryList entries={entries} />
        ) : (
          <p className="text-muted">Le prime attività stanno arrivando.</p>
        )}

        <section className="rounded-3xl bg-brand p-6 text-white sm:p-10">
          <h2 className="text-2xl font-semibold">Hai un&apos;attività?</h2>
          <p className="mt-2 max-w-xl text-slate-300">
            Crea la tua tessera fedeltà digitale in pochi minuti e fatti trovare qui. {TRIAL_DAYS} giorni gratis, senza carta.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/registrati" className="btn btn-primary">
              Inizia gratis
            </Link>
            <Link href="/negozi" className="btn bg-white/10 text-white hover:bg-white/20">
              Perché conviene
            </Link>
          </div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
