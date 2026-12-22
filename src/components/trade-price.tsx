"use client";

import Link from "next/link";
import { useTrade } from "@/components/trade-context";

const included = ["Clienti e tessere illimitati", "Notifiche senza costi per messaggio", "I dati dei clienti restano tuoi", "Accesso per lo staff"];

/** Chiusura: il prezzo e quante visite in più lo coprono, per l'attività scelta. */
export function TradePrice({ priceCents, priceLabel, yearlyLabel, trialDays }: { priceCents: number; priceLabel: string; yearlyLabel: string; trialDays: number }) {
  const { trade } = useTrade();
  const visits = Math.ceil(priceCents / 100 / trade.spend);

  return (
    <section className="text-white transition-colors duration-500" style={{ background: trade.ink }}>
      <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <h2 className="title-hero max-w-4xl">
          {visits === 1 ? "Una visita in più" : `${visits} visite in più`} al mese e si è ripagata.
        </h2>
        <p className="mt-4 max-w-2xl text-white/80">
          Esempio per {trade.phrase} con una spesa media di {trade.spend} € a cliente. È un conto sull&apos;incasso, senza il costo del
          premio: <Link href="/negozi" className="underline underline-offset-4">fai il conto con i tuoi numeri</Link>.
        </p>
        <div className="mt-14 grid gap-10 lg:grid-cols-[1.3fr_1fr] lg:items-end">
          <div>
            <p className="text-[clamp(4.5rem,17vw,10rem)] leading-[0.85] font-bold tracking-[-0.05em] whitespace-nowrap" style={{ color: trade.ground }}>
              {priceLabel}
            </p>
            <p className="mt-5 text-lg">al mese per negozio, IVA inclusa. Oppure {yearlyLabel} all&apos;anno, con 2 mesi gratis.</p>
          </div>
          <ul className="divide-y divide-white/25 border-y border-white/25 text-lg">
            {included.map((item) => (
              <li key={item} className="py-3">{item}</li>
            ))}
          </ul>
        </div>
        <Link href="/registrati" className="btn btn-lg mt-12" style={{ background: trade.ground, color: trade.ink }}>
          Prova {trialDays} giorni gratis
        </Link>
        <p className="mt-3 text-sm text-white/80">Non serve la carta di credito. Disdici quando vuoi.</p>
      </div>
    </section>
  );
}
