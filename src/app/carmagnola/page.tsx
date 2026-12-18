import type { Metadata } from "next";
import Link from "next/link";
import { Coffee, HeartHandshake, MapPin, Phone, Mail, Scissors, ShoppingBag, Sparkles, Store, UtensilsCrossed } from "lucide-react";
import { CardPreview } from "@/components/card-preview";
import { DemoVideo } from "@/components/demo-video";
import { JsonLd } from "@/components/json-ld";
import { appUrl } from "@/lib/config";
import { GEO, graph, organizationLd, softwareLd } from "@/lib/seo";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { PRICE_LABEL, PRICE_PER_DAY_LABEL, TRIAL_DAYS, VAT_NOTE, YEARLY_LABEL } from "@/lib/billing";
import { defaultDesign, type CardDesign } from "@/lib/card-design";
import { COMPANY } from "@/lib/legal";
import { DirectoryCard } from "@/components/directory-list";
import { inTown, listedBusinesses } from "@/lib/directory";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tessera fedeltà digitale per i negozi di Carmagnola",
  description: `Fidelity by Bitora, fatto a Carmagnola: la tessera fedeltà nel telefono dei tuoi clienti. ${TRIAL_DAYS} giorni gratis, poi ${PRICE_LABEL} al mese IVA inclusa.`,
  alternates: { canonical: "/carmagnola" },
  openGraph: { url: "/carmagnola", title: "Tessera fedeltà digitale per i negozi di Carmagnola" },
  other: { "geo.placename": "Carmagnola (TO), Piemonte" },
};

const bar: CardDesign = {
  ...defaultDesign("Caffè in piazza"),
  backgroundColor: "#3b2a20",
  foregroundColor: "#fdf6ec",
  labelColor: "#e8c39e",
  accentColor: "#c08552",
  stampIcon: "coffee",
  reward: "la colazione offerta",
};
const salon: CardDesign = {
  ...defaultDesign("Salone di bellezza"),
  backgroundColor: "#fbf3f0",
  foregroundColor: "#3a2c2e",
  labelColor: "#8f4e56",
  accentColor: "#8f4e56",
  stampIcon: "heart",
  reward: "una piega omaggio",
};

const businesses = [
  { icon: Coffee, title: "Bar e caffetterie", text: "Un timbro a ogni colazione, il decimo caffè lo offri tu." },
  { icon: UtensilsCrossed, title: "Pizzerie e ristoranti", text: "Premia chi torna e avvisa quando c'è la serata speciale." },
  { icon: Scissors, title: "Parrucchieri ed estetiste", text: "Ricorda ai clienti che è ora di tornare, senza telefonate." },
  { icon: ShoppingBag, title: "Negozi e botteghe", text: "Panetterie, macellerie, abbigliamento, fiori: un premio per chi ti sceglie." },
];

const reasons = [
  { icon: MapPin, title: "Fatto a Carmagnola", text: "Bitora ha sede a Carmagnola: se hai bisogno, siamo qui vicino, non un call center." },
  { icon: HeartHandshake, title: "Ti aiutiamo a partire", text: "Configuriamo insieme la tessera con il tuo logo e il tuo premio, e ti spieghiamo come dare i timbri." },
  { icon: Sparkles, title: "Più clienti che tornano", text: "La tessera sta nel telefono, non si perde, e con una notifica richiami chi non passa da un po'." },
  { icon: Store, title: "Il commercio del territorio", text: `Strumenti da grande catena, a ${PRICE_PER_DAY_LABEL} al giorno, per le attività della città.` },
];

export default async function CarmagnolaPage() {
  const local = inTown(await listedBusinesses(), "carmagnola");
  const tel = COMPANY.phone.replace(/\s/g, "");
  return (
    <>
      <JsonLd
        data={graph(organizationLd(), softwareLd(), {
          "@type": "ProfessionalService",
          "@id": `${appUrl()}/carmagnola#servizio`,
          name: "Fidelity by Bitora · Carmagnola",
          description: "Tessere fedeltà digitali per bar, negozi, parrucchieri e attività di Carmagnola e dintorni, con supporto locale.",
          url: `${appUrl()}/carmagnola`,
          telephone: tel,
          email: COMPANY.email,
          parentOrganization: { "@id": "https://bitora.it/#organization" },
          address: { "@type": "PostalAddress", addressLocality: GEO.locality, addressRegion: GEO.province, postalCode: GEO.postalCode, addressCountry: GEO.country },
          geo: { "@type": "GeoCoordinates", latitude: GEO.latitude, longitude: GEO.longitude },
          areaServed: [
            { "@type": "City", name: "Carmagnola" },
            { "@type": "AdministrativeArea", name: "Città metropolitana di Torino" },
            { "@type": "AdministrativeArea", name: "Piemonte" },
          ],
          priceRange: "€",
        })}
      />
      <PublicHeader current="negozi" />
      <section className="bg-[radial-gradient(80%_60%_at_85%_10%,#fecaca_0%,transparent_55%),radial-gradient(60%_50%_at_0%_100%,#e0f2fe_0%,transparent_70%)]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr]">
          <div>
            <p className="flex items-center gap-2 text-sm font-medium uppercase tracking-widest text-cta">
              <MapPin className="size-4" /> Carmagnola
            </p>
            <h1 className="mt-3 text-4xl leading-[1.1] font-medium tracking-tight sm:text-5xl">
              La tessera fedeltà digitale per i negozi di Carmagnola.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Basta cartoncini che si perdono. I tuoi clienti inquadrano il QR alla cassa e hanno la tessera sempre nel
              telefono: timbri, premi e novità del tuo negozio. Creata da Bitora, qui a Carmagnola.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrati" className="btn btn-primary">
                Prova {TRIAL_DAYS} giorni gratis
              </Link>
              <a href={`tel:${tel}`} className="btn btn-ghost">
                <Phone className="size-4" /> Chiamaci
              </a>
            </div>
            <p className="mt-3 text-sm text-muted">
              Poi {PRICE_LABEL} al mese, {VAT_NOTE}. Nessuna carta per la prova, nessun vincolo.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-[300px] pb-16 sm:max-w-[360px] sm:pb-20">
            <div className="absolute top-12 right-0 w-[88%] rotate-6 opacity-95 sm:-right-8">
              <CardPreview design={salon} logoUrl={null} stamps={4} customerName="Chiara" />
            </div>
            <div className="relative w-[92%] -rotate-2">
              <CardPreview design={bar} logoUrl={null} stamps={7} customerName="Marco" />
            </div>
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-20 px-4 py-16">
        <DemoVideo text="L'esempio è una sartoria di Carmagnola: il cliente inquadra il QR, riceve la tessera, in cassa si dà il timbro." />

        {local.length > 0 ? (
          <section>
            <h2 className="text-2xl font-medium sm:text-3xl">Già con Fidelity a Carmagnola</h2>
            <p className="mt-1 text-muted">Le attività della città dove si raccolgono già timbri e premi nel telefono.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {local.map((entry) => (
                <DirectoryCard key={entry.id} entry={entry} />
              ))}
            </div>
            <Link href="/attivita" className="mt-4 inline-block text-sm text-cta underline">
              Tutte le attività aderenti
            </Link>
          </section>
        ) : null}

        <section>
          <h2 className="text-2xl font-medium sm:text-3xl">Per le attività della città</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {businesses.map((item) => (
              <div key={item.title} className="panel">
                <span className="grid size-10 place-items-center rounded-full bg-cta-soft text-cta">
                  <item.icon className="size-5" />
                </span>
                <p className="mt-3 font-medium">{item.title}</p>
                <p className="mt-1 text-sm text-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="grid gap-4 rounded-3xl bg-brand p-6 text-white sm:grid-cols-2 sm:p-10 lg:grid-cols-4">
          {reasons.map((item) => (
            <div key={item.title}>
              <item.icon className="size-6 text-sky-300" />
              <p className="mt-3 text-lg font-medium">{item.title}</p>
              <p className="mt-1 text-sm text-slate-300">{item.text}</p>
            </div>
          ))}
        </section>

        <section className="grid items-start gap-6 lg:grid-cols-2">
          <div className="panel">
            <h2 className="text-2xl font-medium">Come si parte</h2>
            <ol className="mt-4 space-y-3 text-sm">
              {[
                "Crei l'account e configuri la tessera: logo, colori, premio. Pochi minuti, o la facciamo insieme.",
                "Stampi il poster con il QR e lo appendi alla cassa o in vetrina.",
                "I clienti lo inquadrano e hanno la tessera nel telefono, su iPhone anche in Apple Wallet.",
                "A ogni visita inquadri la loro tessera e aggiungi il timbro. Al traguardo, il premio.",
              ].map((step, index) => (
                <li key={step} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-cta text-xs font-medium text-white">
                    {index + 1}
                  </span>
                  <span className="pt-1 text-slate-700">{step}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="panel text-center">
            <p className="text-sm font-medium uppercase tracking-widest text-muted">Tutto incluso</p>
            <p className="mt-2 text-5xl font-medium">
              {PRICE_LABEL}
              <span className="text-lg font-normal text-muted"> / mese</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              {VAT_NOTE} · {TRIAL_DAYS} giorni gratis · clienti illimitati · disdici quando vuoi
            </p>
            <p className="mt-2 text-sm">
              Oppure <strong>{YEARLY_LABEL} all&apos;anno</strong>, con 2 mesi gratis.
            </p>
            <Link href="/registrati" className="btn btn-primary mt-6 w-full">
              Inizia la prova gratuita
            </Link>
            <Link href="/negozi" className="mt-3 inline-block text-sm text-cta underline">
              Tutti i vantaggi e le domande frequenti
            </Link>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-white p-6 sm:p-10">
          <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
            <div>
              <h2 className="text-2xl font-medium sm:text-3xl">Parliamone di persona</h2>
              <p className="mt-2 text-muted">
                Hai un&apos;attività a Carmagnola o nei dintorni? Chiamaci o scrivici: ti mostriamo come funziona e la
                prepariamo insieme.
              </p>
              <p className="mt-3 text-sm text-muted">
                {COMPANY.brand} · {COMPANY.holder} · {COMPANY.city}
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row md:flex-col">
              <a href={`tel:${tel}`} className="btn btn-primary">
                <Phone className="size-4" /> {COMPANY.phone}
              </a>
              <a href={`mailto:${COMPANY.email}?subject=${encodeURIComponent("Tessera fedeltà per il mio negozio a Carmagnola")}`} className="btn btn-ghost">
                <Mail className="size-4" /> {COMPANY.email}
              </a>
            </div>
          </div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
