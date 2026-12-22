import Link from "next/link";
import { ClientStory } from "@/components/client-story";
import { DemoVideo } from "@/components/demo-video";
import { JsonLd } from "@/components/json-ld";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { QrCode } from "@/components/qr-code";
import { TradeHero } from "@/components/trade-hero";
import { PRICE_LABEL, TRIAL_DAYS, YEARLY_LABEL } from "@/lib/billing";
import { appUrl } from "@/lib/config";
import { SITE_DESCRIPTION, SITE_NAME, graph, organizationLd, softwareLd } from "@/lib/seo";
import { TRADES } from "@/lib/trades";

const steps = [
  { title: "Crei la tessera", text: "Logo, colori, premio e numero di timbri, con l'anteprima davanti. Bastano pochi minuti." },
  { title: "Appendi il QR", text: "Stampi il poster già pronto e lo metti alla cassa o in vetrina." },
  { title: "Dai i timbri", text: "Inquadri la tessera del cliente con il tuo telefono. Funziona con la cassa e il POS che hai già." },
];

const included = [
  "Clienti e tessere illimitati",
  "Notifiche incluse, senza costi per messaggio",
  "I dati dei clienti restano tuoi",
  "Accesso per lo staff, senza toccare le impostazioni",
];

function homeLd() {
  const base = appUrl();
  return graph(
    organizationLd(),
    { "@type": "WebSite", "@id": `${base}/#website`, url: base, name: SITE_NAME, inLanguage: "it-IT", publisher: { "@id": "https://bitora.it/#organization" } },
    softwareLd(),
    {
      "@type": "VideoObject",
      name: "Fidelity by Bitora: come funziona la tessera fedeltà digitale",
      description: "Il cliente inquadra il QR in negozio, riceve la tessera nel telefono e in cassa riceve il timbro. Esempio: Sartoria Kristina, Carmagnola.",
      thumbnailUrl: `${base}/demo/fidelity-demo-poster.jpg`,
      contentUrl: `${base}/demo/fidelity-demo.mp4?v=2`,
      uploadDate: "2026-12-18",
      duration: "PT36S",
      inLanguage: "it-IT",
    },
  );
}

export const metadata = {
  description: SITE_DESCRIPTION,
  alternates: { canonical: "/" },
};

export default function Home() {
  const poster = TRADES[0];
  return (
    <>
      <JsonLd data={homeLd()} />
      <PublicHeader />
      <TradeHero trialDays={TRIAL_DAYS} />

      <main className="mx-auto max-w-6xl space-y-24 px-4 py-20">
        <ClientStory />

        <section className="grid items-center gap-10 lg:grid-cols-[1fr_1.3fr] lg:gap-16">
          <div className="mx-auto flex w-full max-w-[300px] -rotate-2 flex-col items-center gap-5 rounded-lg px-7 py-9 text-center shadow-2xl" style={{ background: poster.ground, color: poster.ink }}>
            <p className="text-xl font-bold">{poster.design.title}</p>
            <p className="text-2xl leading-tight font-bold">Inquadra il QR e ottieni la tua tessera</p>
            <div className="rounded-xl bg-white p-4">
              <QrCode value={appUrl()} className="size-40" />
            </div>
            <p className="font-medium">Con {poster.design.goal} timbri ricevi {poster.design.reward}</p>
          </div>
          <div>
            <h2 className="title-section">A te restano tre cose da fare.</h2>
            <ol className="mt-8 space-y-6">
              {steps.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[3rem_1fr] items-start">
                  <span className="text-4xl leading-none font-bold text-cta">{index + 1}</span>
                  <div>
                    <h3 className="text-xl font-bold">{step.title}</h3>
                    <p className="mt-1 max-w-md text-slate-600">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <DemoVideo title="Dal QR al timbro, passo per passo" text="36 secondi, con audio. L'esempio è la Sartoria Kristina di Carmagnola." />
      </main>

      <section className="bg-brand text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-20 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <h2 className="title-section">Provala {TRIAL_DAYS} giorni. Poi costa {PRICE_LABEL} al mese.</h2>
            <p className="mt-4 max-w-lg text-lg text-slate-300">
              IVA inclusa, per negozio. Oppure {YEARLY_LABEL} all&apos;anno, con 2 mesi gratis. Disdici quando vuoi dal pannello.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrati" className="btn btn-lg bg-white text-brand">
                Crea la tua tessera
              </Link>
              <Link href="/negozi" className="btn btn-lg underline underline-offset-4">
                Fai il conto per la tua attività
              </Link>
            </div>
          </div>
          <ul className="divide-y divide-white/20 border-y border-white/20">
            {included.map((item) => (
              <li key={item} className="py-3">{item}</li>
            ))}
          </ul>
        </div>
      </section>
      <LegalFooter />
    </>
  );
}
