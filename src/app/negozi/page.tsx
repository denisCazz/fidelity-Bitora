import type { Metadata } from "next";
import Link from "next/link";
import { BellRing, Check, Clock, CreditCard, MapPin, RefreshCcw, Smartphone, Users, X } from "lucide-react";
import { CardPreview } from "@/components/card-preview";
import { LegalFooter } from "@/components/legal-footer";
import { DemoVideo } from "@/components/demo-video";
import { JsonLd } from "@/components/json-ld";
import { graph, softwareLd } from "@/lib/seo";
import { PaybackCalculator } from "@/components/payback-calculator";
import { PublicHeader } from "@/components/public-header";
import { PRICE_CENTS, PRICE_LABEL, PRICE_PER_DAY_LABEL, TRIAL_DAYS, VAT_NOTE, YEARLY_LABEL, YEARLY_SAVING_LABEL } from "@/lib/billing";
import { defaultDesign, type CardDesign } from "@/lib/card-design";

export const metadata: Metadata = {
  title: "Per i negozi: perché conviene",
  description: `La tessera fedeltà digitale per la tua attività: ${TRIAL_DAYS} giorni gratis, poi ${PRICE_LABEL} al mese IVA inclusa.`,
  alternates: { canonical: "/negozi" },
  openGraph: { url: "/negozi", title: "Fidelity by Bitora per i negozi: perché conviene" },
};

const design: CardDesign = {
  ...defaultDesign("Il tuo negozio"),
  backgroundColor: "#14532d",
  foregroundColor: "#f0fdf4",
  labelColor: "#bbf7d0",
  accentColor: "#4ade80",
  stampIcon: "heart",
  reward: "un regalo per te",
};

const reasons = [
  { icon: RefreshCcw, title: "I clienti tornano", text: "Ogni timbro avvicina al premio; dopo qualche settimana senza visite la tessera invita da sola a tornare e il giorno del compleanno fa i tuoi auguri." },
  { icon: BellRing, title: "Notifiche incluse", text: "Avvisi a ogni timbro e messaggi a tutti i clienti (posti liberi, promozioni, auguri) senza pagare ogni messaggio come con gli SMS." },
  { icon: Smartphone, title: "Nessuna app da scaricare", text: "Su iPhone la tessera va in Apple Wallet, sempre a portata di mano; su ogni telefono si apre anche dal sito. Niente cartoncini da perdere." },
  { icon: Users, title: "Conosci i tuoi clienti", text: "Nome, email e telefono di chi si iscrive, quante volte torna e chi ha un premio da ritirare." },
  { icon: Clock, title: "Pronta in pochi minuti", text: "Logo, colori, premio e campi personalizzati con anteprima dal vivo. Poi stampi il QR e lo appendi." },
  { icon: MapPin, title: "Staff e più sedi", text: "Chi è in cassa dà i timbri dal telefono, senza accesso alle impostazioni. Una persona può gestire più negozi." },
];

const comparison = [
  { label: "Cartoncini stampati", bad: ["Si perdono o si dimenticano", "Nessun contatto con il cliente", "Ristampe continue"] },
  { label: "App su misura", bad: ["Costi di sviluppo alti", "Pochi clienti la scaricano", "Da aggiornare ogni anno"] },
  { label: "Campagne SMS", bad: ["Si paga ogni messaggio", "Nessuna tessera né premio", "Spesso ignorate"] },
  {
    label: "Programmi legati al POS",
    bad: ["Il cliente deve scaricare un'altra app", "Funzionano solo con quel sistema di pagamento", "Il marchio in primo piano è il loro, non il tuo"],
  },
];

const faq = [
  { q: "Serve una carta di credito per provare?", a: `No. I ${TRIAL_DAYS} giorni di prova partono alla registrazione; l'abbonamento lo attivi tu dal pannello quando vuoi.` },
  { q: "Funziona su iPhone e Android?", a: "Sì: su iPhone la tessera va in Apple Wallet; su Android si apre dal sito e si mostra il QR in cassa. Google Wallet arriva prossimamente." },
  { q: "Posso disdire quando voglio?", a: "Sì, dal pannello, senza vincoli. Resta attivo fino alla fine del mese già pagato." },
  { q: "Cosa succede alle tessere se l'abbonamento scade?", a: "Restano nei telefoni dei clienti; le nuove iscrizioni e i timbri si sospendono e ripartono appena rinnovi, con tutti i timbri già raccolti." },
  { q: "Come si disdice?", a: "Dal pannello, in «Abbonamento e dati», con un clic. Resta attivo fino alla fine del periodo pagato (mese o anno), poi niente più addebiti. Puoi cambiare idea fino a quella data." },
  { q: "Di chi sono i dati dei clienti?", a: "Tuoi: sei il titolare del trattamento e Bitora li tratta solo per tuo conto (accordo art. 28 GDPR incluso). Puoi esportarli in CSV e cancellarli quando vuoi; i messaggi promozionali arrivano solo a chi ha dato il consenso." },
  { q: "Ho più negozi: quanto pago?", a: `${PRICE_LABEL} al mese o ${YEARLY_LABEL} all'anno, IVA inclusa, per ogni negozio, gestiti tutti dallo stesso account.` },
];

export default function ForBusinessesPage() {
  return (
    <>
      <JsonLd
        data={graph(softwareLd(), {
          "@type": "FAQPage",
          mainEntity: faq.map((item) => ({ "@type": "Question", name: item.q, acceptedAnswer: { "@type": "Answer", text: item.a } })),
        })}
      />
      <PublicHeader />
      <section className="bg-[#a8ecc0] text-[#0b3b20]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h1 className="title-hero">
              Clienti che tornano, a {PRICE_PER_DAY_LABEL} al giorno.
            </h1>
            <p className="mt-5 max-w-xl text-lg">
              {PRICE_LABEL} al mese, IVA inclusa. Quando si ripaga dipende dalla tua
              attività: a un parrucchiere basta un appuntamento in più al mese, a un bar servono qualche colazione in più
              ogni settimana. Fai il conto qui sotto.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrati" className="btn btn-lg bg-[#0b3b20] text-white">
                Prova {TRIAL_DAYS} giorni gratis
              </Link>
              <Link href="/accedi" className="btn btn-lg underline underline-offset-4">
                Ho già un account
              </Link>
            </div>
            <p className="mt-3 text-sm">Nessuna carta richiesta per la prova. Disdici quando vuoi.</p>
          </div>
          <div className="mx-auto w-full max-w-[320px] -rotate-2">
            <CardPreview design={design} logoUrl={null} stamps={7} customerName="Giulia Neri" />
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-6xl space-y-20 px-4 py-16">
        <DemoVideo />

        <section className="space-y-4">
          <div>
            <h2 className="title-section">Quando si ripaga</h2>
            <p className="mt-1 text-muted">Quante visite in più al mese servono per coprire l&apos;abbonamento mensile.</p>
          </div>
          <PaybackCalculator priceCents={PRICE_CENTS} priceLabel={PRICE_LABEL} />
        </section>

        <section>
          <h2 className="title-section">Perché conviene</h2>
          <div className="mt-8 grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {reasons.map((reason) => (
              <div key={reason.title} className="flex gap-4">
                <reason.icon className="mt-0.5 size-7 shrink-0 text-cta" />
                <div>
                  <h3 className="text-xl font-bold">{reason.title}</h3>
                  <p className="mt-1 text-slate-600">{reason.text}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="title-section">Rispetto alle alternative</h2>
          <div className="mt-8 overflow-hidden rounded-3xl border border-line bg-white">
            <div className="grid gap-4 bg-brand p-6 text-white md:grid-cols-[14rem_1fr] sm:p-8">
              <h3 className="text-xl font-bold">Fidelity by Bitora</h3>
              <ul className="grid gap-x-8 gap-y-2 sm:grid-cols-2">
                {["Sempre nel telefono del cliente, senza app", "Funziona con qualsiasi cassa e POS", "Il tuo nome e il tuo logo sulla tessera", "Notifiche incluse nel prezzo", `${PRICE_LABEL} al mese IVA inclusa, o ${YEARLY_LABEL} all'anno`].map((point) => (
                  <li key={point} className="flex gap-2">
                    <Check className="mt-1 size-4 shrink-0 text-emerald-300" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
            {comparison.map((item) => (
              <div key={item.label} className="grid gap-3 border-t border-line p-6 md:grid-cols-[14rem_1fr] sm:px-8">
                <h3 className="font-bold">{item.label}</h3>
                <ul className="grid gap-x-8 gap-y-2 text-slate-600 sm:grid-cols-3">
                  {item.bad.map((point) => (
                    <li key={point} className="flex gap-2">
                      <X className="mt-1 size-4 shrink-0 text-red-600" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section id="prezzo" className="mx-auto max-w-md scroll-mt-24">
          <div className="panel text-center">
            <CreditCard className="mx-auto size-7 text-cta" />
            <h2 className="mt-3 text-xl font-bold">Un solo prezzo, tutto incluso</h2>
            <p className="mt-2 text-5xl font-bold tracking-tight">
              {PRICE_LABEL}
              <span className="text-lg font-normal text-muted"> / mese</span>
            </p>
            <p className="mt-1 text-sm text-muted">
              per negozio · {VAT_NOTE} · {TRIAL_DAYS} giorni gratis
            </p>
            <p className="mt-3 rounded-xl bg-cta-soft px-3 py-2 text-sm text-slate-800">
              Oppure <strong>{YEARLY_LABEL} all&apos;anno</strong>: 2 mesi gratis, risparmi {YEARLY_SAVING_LABEL}.
            </p>
            <ul className="mt-6 space-y-2 text-left text-sm">
              {[
                "Clienti e tessere illimitati",
                "Apple Wallet e tessera sul sito (Google Wallet in arrivo)",
                "Notifiche e messaggi a tutti i clienti",
                "Inviti a tornare e auguri di compleanno automatici",
                "Visibilità nell'elenco delle attività aderenti",
                "Poster con QR da stampare",
                "Staff con permessi e più sedi",
                "Disdici quando vuoi",
              ].map((item) => (
                <li key={item} className="flex gap-2">
                  <Check className="size-4 shrink-0 text-emerald-600" />
                  {item}
                </li>
              ))}
            </ul>
            <Link href="/registrati" className="btn btn-primary mt-6 w-full">
              Inizia la prova gratuita
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-3xl">
          <h2 className="title-section">Domande frequenti</h2>
          <div className="mt-6 divide-y divide-line rounded-2xl border border-line bg-white">
            {faq.map((item) => (
              <details key={item.q} className="group p-5">
                <summary className="cursor-pointer list-none font-medium">
                  <span className="mr-2 inline-block transition group-open:rotate-90">›</span>
                  {item.q}
                </summary>
                <p className="mt-2 text-sm text-muted">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
