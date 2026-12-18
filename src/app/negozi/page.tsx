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
      <PublicHeader current="negozi" />
      <section className="bg-[radial-gradient(80%_60%_at_80%_10%,#bbf7d0_0%,transparent_60%),radial-gradient(60%_50%_at_0%_100%,#e0f2fe_0%,transparent_70%)]">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 sm:py-20 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-cta">Per i negozi</p>
            <h1 className="mt-3 text-4xl leading-[1.1] font-medium tracking-tight sm:text-5xl">
              Clienti che tornano, a {PRICE_PER_DAY_LABEL} al giorno.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              {PRICE_LABEL} al mese, IVA inclusa. Quando si ripaga dipende dalla tua
              attività: a un parrucchiere basta un appuntamento in più al mese, a un bar servono qualche colazione in più
              ogni settimana. Fai il conto qui sotto.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrati" className="btn btn-primary">
                Prova {TRIAL_DAYS} giorni gratis
              </Link>
              <Link href="/accedi" className="btn btn-ghost">
                Ho già un account
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted">Nessuna carta richiesta per la prova. Disdici quando vuoi.</p>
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
            <h2 className="text-2xl font-medium sm:text-3xl">Quando si ripaga</h2>
            <p className="mt-1 text-muted">Quante visite in più al mese servono per coprire l&apos;abbonamento mensile.</p>
          </div>
          <PaybackCalculator priceCents={PRICE_CENTS} priceLabel={PRICE_LABEL} />
        </section>

        <section>
          <h2 className="text-2xl font-medium sm:text-3xl">Perché conviene</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {reasons.map((reason) => (
              <div key={reason.title} className="panel">
                <span className="grid size-10 place-items-center rounded-full bg-cta-soft text-cta">
                  <reason.icon className="size-5" />
                </span>
                <p className="mt-3 font-medium">{reason.title}</p>
                <p className="mt-1 text-sm text-muted">{reason.text}</p>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-medium sm:text-3xl">Rispetto alle alternative</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {comparison.map((item) => (
              <div key={item.label} className="panel">
                <p className="font-medium">{item.label}</p>
                <ul className="mt-3 space-y-2 text-sm text-muted">
                  {item.bad.map((point) => (
                    <li key={point} className="flex gap-2">
                      <X className="size-4 shrink-0 text-red-500" />
                      {point}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="rounded-[1.25rem] bg-brand p-5 text-white">
              <p className="font-medium">Fidelity by Bitora</p>
              <ul className="mt-3 space-y-2 text-sm text-slate-200">
                {["Sempre nel telefono del cliente, senza app", "Funziona con qualsiasi cassa e POS", "Il tuo nome e il tuo logo sulla tessera", "Notifiche incluse nel prezzo", `${PRICE_LABEL} al mese IVA inclusa, o ${YEARLY_LABEL} all'anno`].map((point) => (
                  <li key={point} className="flex gap-2">
                    <Check className="size-4 shrink-0 text-sky-300" />
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-md">
          <div className="panel text-center">
            <CreditCard className="mx-auto size-7 text-cta" />
            <p className="mt-3 text-sm font-medium uppercase tracking-widest text-muted">Tutto incluso</p>
            <p className="mt-2 text-5xl font-medium">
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
          <h2 className="text-2xl font-medium sm:text-3xl">Domande frequenti</h2>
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
