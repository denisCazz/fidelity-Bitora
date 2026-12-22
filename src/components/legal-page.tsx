import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { LEGAL_UPDATED } from "@/lib/legal";

export function LegalPage({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <PublicHeader />
      <main className="mx-auto max-w-3xl px-4 py-12">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-muted">Ultimo aggiornamento: {LEGAL_UPDATED}</p>
        {intro ? <div className="mt-6 rounded-2xl bg-cta-soft p-5 text-sm text-slate-800">{intro}</div> : null}
        <article className="legal mt-4">{children}</article>
      </main>
      <LegalFooter />
    </>
  );
}
