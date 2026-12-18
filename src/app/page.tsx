import Link from "next/link";
import { BellRing, Layers, Paintbrush, Printer, Smartphone, Stamp, Users } from "lucide-react";
import { CardPreview } from "@/components/card-preview";
import { DemoVideo } from "@/components/demo-video";
import { JsonLd } from "@/components/json-ld";
import { appUrl } from "@/lib/config";
import { SITE_DESCRIPTION, SITE_NAME, graph, organizationLd, softwareLd } from "@/lib/seo";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { PRICE_LABEL, YEARLY_LABEL } from "@/lib/billing";
import { defaultDesign, type CardDesign } from "@/lib/card-design";

const steps = [
  { icon: Paintbrush, title: "Configura la tessera", text: "Nome, logo, colori, timbri, premio e i campi che vuoi mostrare." },
  { icon: Printer, title: "Stampa il QR", text: "Appendi il poster in negozio: è pronto appena pubblichi la tessera." },
  { icon: Smartphone, title: "I clienti la scaricano", text: "Inquadrano il QR, accedono con l'email e la aggiungono ad Apple Wallet." },
  { icon: Stamp, title: "Timbri in un tocco", text: "In cassa inquadri il QR della tessera e aggiungi il timbro." },
];

const features = [
  { icon: BellRing, title: "Notifiche sul telefono", text: "A ogni timbro, quando il premio è pronto e quando mandi una novità a tutti i clienti." },
  { icon: Layers, title: "Tutte le tessere in un posto", text: "Con un solo account i clienti ritrovano le tessere di tutti i negozi Bitora." },
  { icon: Users, title: "Staff e più sedi", text: "Titolari e cassa con permessi diversi; una persona può gestire più negozi." },
];

const bar: CardDesign = {
  ...defaultDesign("Bar Centrale"),
  backgroundColor: "#3b2a20",
  foregroundColor: "#fdf6ec",
  labelColor: "#e8c39e",
  accentColor: "#c08552",
  stampIcon: "coffee",
  reward: "un caffè omaggio",
};
const salon: CardDesign = { ...defaultDesign("Studio Luca"), reward: "una piega omaggio", stampIcon: "scissors" };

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
  return (
    <>
      <JsonLd data={homeLd()} />
      <PublicHeader />

      <section className="relative overflow-hidden bg-[radial-gradient(80%_60%_at_80%_10%,#bae6fd_0%,transparent_60%),radial-gradient(60%_50%_at_0%_100%,#e0f2fe_0%,transparent_70%)]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-cta">Fidelity by Bitora</p>
            <h1 className="mt-3 text-4xl leading-[1.1] font-medium tracking-tight sm:text-6xl">
              La tessera fedeltà della tua attività, nel Wallet dei tuoi clienti.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Niente cartoncini da perdere: configuri la tessera in pochi minuti, stampi il QR e i clienti la aggiungono ad
              Apple Wallet. Timbri, premi e messaggi arrivano direttamente sul loro telefono.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/negozi" className="btn btn-primary">
                Ho un negozio
              </Link>
              <Link href="/tessere" className="btn btn-ghost">
                Sono un cliente
              </Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-[300px] pb-16 sm:max-w-[380px] sm:pb-24">
            <div className="absolute top-14 right-0 w-[88%] rotate-6 opacity-95 sm:-right-10">
              <CardPreview design={salon} logoUrl={null} stamps={8} customerName="Giulia Neri" />
            </div>
            <div className="relative w-[92%] -rotate-2 sm:-rotate-3">
              <CardPreview design={bar} logoUrl={null} stamps={6} customerName="Mario Rossi" />
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-20 px-4 py-16">
        <DemoVideo />

        <section>
          <h2 className="text-2xl font-medium sm:text-3xl">Come funziona</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((step, index) => (
              <div key={step.title} className="panel">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-full bg-cta-soft text-cta">
                    <step.icon className="size-5" />
                  </span>
                  <span className="text-sm text-muted">Passo {index + 1}</span>
                </div>
                <p className="mt-3 font-medium">{step.title}</p>
                <p className="mt-1 text-sm text-muted">{step.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 rounded-3xl bg-brand p-6 text-white sm:grid-cols-3 sm:p-10">
          {features.map((feature) => (
            <div key={feature.title}>
              <feature.icon className="size-6 text-sky-300" />
              <p className="mt-3 text-lg font-medium">{feature.title}</p>
              <p className="mt-1 text-sm text-slate-300">{feature.text}</p>
            </div>
          ))}
        </section>

        <section className="text-center">
          <h2 className="text-2xl font-medium sm:text-3xl">14 giorni gratis, poi {PRICE_LABEL} al mese IVA inclusa</h2>
          <p className="mt-2 text-muted">
            Oppure {YEARLY_LABEL} all&apos;anno, con 2 mesi gratis. Crea l&apos;account, personalizza la tessera e stampa il QR.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/registrati" className="btn btn-primary">
              Prova gratis
            </Link>
            <Link href="/negozi" className="btn btn-ghost">
              Perché conviene
            </Link>
          </div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
