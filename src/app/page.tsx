import Link from "next/link";
import { BarChart3, BellRing, Check, Gift, Layers, Megaphone, RefreshCcw, Smartphone, Store, UserRound } from "lucide-react";
import { CardPreview } from "@/components/card-preview";
import { DemoVideo } from "@/components/demo-video";
import { JsonLd } from "@/components/json-ld";
import { appUrl } from "@/lib/config";
import { SITE_DESCRIPTION, SITE_NAME, graph, organizationLd, softwareLd } from "@/lib/seo";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { PRICE_LABEL, TRIAL_DAYS, YEARLY_LABEL } from "@/lib/billing";
import { defaultDesign, type CardDesign } from "@/lib/card-design";

const benefits = [
  {
    icon: Gift,
    title: "Premi pensati per la tua attività",
    text: "Scegli tu quanti timbri servono e cosa regalare: un caffè, una piega, uno sconto. Con il tuo nome, il tuo logo e i tuoi colori.",
  },
  {
    icon: BellRing,
    title: "Clienti coinvolti in automatico",
    text: "A ogni timbro la tessera si aggiorna nel telefono e arriva una notifica. Quando il premio è pronto, il cliente lo sa subito.",
  },
  {
    icon: Megaphone,
    title: "Promozioni in pochi clic",
    text: "Un posto libero oggi, la novità del mese, un'offerta per il weekend: scrivi il messaggio e arriva a chi ha scelto di riceverlo.",
  },
];

const forShop = [
  "Crei la tessera dal pannello in pochi minuti, con anteprima dal vivo",
  "Stampi il poster con il QR e lo appendi vicino alla cassa",
  "Dai i timbri dal telefono e vedi crescere i clienti che tornano",
];
const forCustomers = [
  "Inquadrano il QR con la fotocamera, senza scaricare app",
  "Lasciano la loro email e hanno subito la tessera, anche in Apple Wallet",
  "A ogni visita mostrano la tessera e raccolgono i timbri fino al premio",
];

const growth = [
  {
    icon: RefreshCcw,
    title: "Il marketing che lavora da solo",
    text: "Chi non passa da un po' riceve un invito a tornare, e il giorno del compleanno i tuoi auguri, anche con un timbro in regalo.",
  },
  {
    icon: BarChart3,
    title: "Conosci i tuoi clienti",
    text: "Iscritti, visite degli ultimi 30 giorni e premi da ritirare a colpo d'occhio. Esporti tutto in CSV quando vuoi.",
  },
  {
    icon: Smartphone,
    title: "Nessuna app, nessun dispositivo",
    text: "Funziona con la cassa e il POS che hai già: basta un telefono per dare i timbri. Ai clienti non serve scaricare nulla.",
  },
  {
    icon: Layers,
    title: "Fatti scoprire",
    text: "La tua attività compare nell'elenco pubblico dei negozi aderenti, e con un solo account i clienti ritrovano tutte le loro tessere.",
  },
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
              Fai tornare chi entra per la prima volta.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              La tessera fedeltà digitale con il nome e il logo della tua attività: timbri, premi e notifiche direttamente nel
              telefono dei clienti. Pronta in pochi minuti, senza app da scaricare e senza dispositivi da comprare.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrati" className="btn btn-primary">
                Prova {TRIAL_DAYS} giorni gratis
              </Link>
              <Link href="/tessere" className="btn btn-ghost">
                Sono un cliente
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted">Nessuna carta richiesta per la prova · Disdici quando vuoi</p>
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
        <section>
          <div className="max-w-2xl">
            <h2 className="text-2xl font-medium sm:text-3xl">Una tessera che lavora per te</h2>
            <p className="mt-2 text-muted">
              Il cartoncino finisce in un cassetto. La tessera nel telefono si fa vedere, ricorda il premio e riporta i clienti
              in negozio.
            </p>
          </div>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {benefits.map((item) => (
              <div key={item.title} className="panel">
                <span className="grid size-10 place-items-center rounded-full bg-cta-soft text-cta">
                  <item.icon className="size-5" />
                </span>
                <p className="mt-3 text-lg font-medium">{item.title}</p>
                <p className="mt-1 text-sm text-muted">{item.text}</p>
              </div>
            ))}
          </div>
          <div className="mt-6">
            <Link href="/registrati" className="btn btn-primary">
              Inizia gratis
            </Link>
          </div>
        </section>

        <DemoVideo />

        <section>
          <h2 className="text-2xl font-medium sm:text-3xl">Facile per te. Facile per i tuoi clienti.</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {[
              { icon: Store, title: "Per il negozio", items: forShop },
              { icon: UserRound, title: "Per i clienti", items: forCustomers },
            ].map((col) => (
              <div key={col.title} className="panel">
                <div className="flex items-center gap-3">
                  <span className="grid size-10 place-items-center rounded-full bg-cta-soft text-cta">
                    <col.icon className="size-5" />
                  </span>
                  <p className="text-lg font-medium">{col.title}</p>
                </div>
                <ol className="mt-4 space-y-3">
                  {col.items.map((item, index) => (
                    <li key={item} className="flex gap-3 text-sm">
                      <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand text-xs text-white">
                        {index + 1}
                      </span>
                      <span className="pt-0.5 text-slate-700">{item}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-brand p-6 text-white sm:p-10">
          <h2 className="text-2xl font-medium sm:text-3xl">Fai crescere la tua attività</h2>
          <div className="mt-8 grid gap-8 sm:grid-cols-2">
            {growth.map((item) => (
              <div key={item.title}>
                <item.icon className="size-6 text-sky-300" />
                <p className="mt-3 text-lg font-medium">{item.title}</p>
                <p className="mt-1 text-sm text-slate-300">{item.text}</p>
              </div>
            ))}
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-200">
            {["Clienti e tessere illimitati", "Notifiche incluse, senza costi per messaggio", "Dati dei clienti tuoi, GDPR incluso"].map((point) => (
              <li key={point} className="flex items-center gap-2">
                <Check className="size-4 text-sky-300" />
                {point}
              </li>
            ))}
          </ul>
        </section>

        <section className="text-center">
          <h2 className="text-2xl font-medium sm:text-3xl">
            {TRIAL_DAYS} giorni gratis, poi {PRICE_LABEL} al mese IVA inclusa
          </h2>
          <p className="mt-2 text-muted">
            Oppure {YEARLY_LABEL} all&apos;anno, con 2 mesi gratis. Crea l&apos;account, personalizza la tessera e stampa il QR.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/registrati" className="btn btn-primary">
              Inizia gratis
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
