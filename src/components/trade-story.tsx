"use client";

import { useEffect, useRef, useState } from "react";
import { PhoneFrame, WalletNotification } from "@/components/phone-scenes";
import { useTrade } from "@/components/trade-context";
import { atStamp } from "@/lib/card-design";
import type { Trade } from "@/lib/trades";

function momentsFor({ design, customer, comeBack, quiet, female }: Trade) {
  const name = customer.split(" ")[0];
  return [
    { when: "Il primo giorno", what: `Inquadra il QR alla cassa e tu ${female ? "le" : "gli"} dai il primo timbro.`, text: `TIMBRI: 1/${design.goal}` },
    { when: "Passa lì vicino", what: "La tessera può comparire da sola sul blocco schermo, se hai indicato dove sei.", text: `Sei vicino a ${design.title}: mostra la tua tessera ✨` },
    { when: "Sparisce per un mese", what: "L'invito a tornare parte da solo, con le tue parole. I giorni li decidi tu.", text: comeBack },
    { when: "Hai un martedì vuoto", what: "Scrivi un messaggio dal pannello e arriva a tutti in una volta.", text: quiet },
    { when: "Compie gli anni", what: "Arrivano i tuoi auguri, anche con un timbro in regalo.", text: `Buon compleanno ${name}! 🎂 Passa a trovarci, abbiamo un pensiero per te.` },
    { when: `Arriva ${atStamp(design.goal, false)}`, what: `Torna a prendersi ${design.reward}. E la tessera riparte.`, text: "TIMBRI: Premio pronto 🎁" },
  ];
}

/** Le notifiche che riceve un cliente: scorrendo, si accumulano sul telefono. */
export function TradeStory() {
  const { trade } = useTrade();
  const [active, setActive] = useState(0);
  const list = useRef<HTMLOListElement>(null);
  const moments = momentsFor(trade);

  useEffect(() => {
    if (!list.current) return;
    // Il momento attivo è quello che attraversa il centro dello schermo.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.index));
      },
      { rootMargin: "-50% 0px -50% 0px" },
    );
    for (const item of list.current.children) observer.observe(item);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="text-white transition-colors duration-500" style={{ background: trade.ink }}>
      <div className="mx-auto max-w-6xl px-4 pt-20 pb-16 sm:pt-28">
        <h2 className="title-hero max-w-4xl" style={{ color: trade.ground }}>
          {trade.customer.split(" ")[0]} è {trade.female ? "venuta" : "venuto"} una volta. Poi ci pensa la tessera.
        </h2>
        <div className="mt-12 lg:mt-0 lg:grid lg:grid-cols-[1fr_auto] lg:gap-20">
          <ol ref={list} className="space-y-14 lg:space-y-0">
            {moments.map((moment, index) => (
              <li
                key={index}
                data-index={index}
                className={`transition-opacity duration-300 lg:flex lg:min-h-[36vh] lg:flex-col lg:justify-center ${index === active ? "" : "lg:opacity-45"}`}
              >
                <h3 className="text-[2rem] leading-none font-bold tracking-tight sm:text-5xl">{moment.when}</h3>
                <p className="mt-3 max-w-lg text-lg leading-relaxed text-white/85">{moment.what}</p>
                <WalletNotification trade={trade} text={moment.text} className="mt-5 max-w-sm lg:hidden" />
              </li>
            ))}
          </ol>
          <div className="hidden lg:block" aria-hidden="true">
            <div className="sticky top-24 py-6">
              <div className="rounded-[46px] ring-2 ring-white/25">
                <PhoneFrame>
                  <div className="absolute inset-0 px-2.5 pt-14" style={{ background: `linear-gradient(165deg, ${trade.ground} 25%, ${trade.ink} 125%)`, color: trade.ink }}>
                    <p className="text-center text-[62px] leading-none font-semibold tracking-tight">10:24</p>
                    <div className="mt-8 space-y-2">
                      {moments
                        .map((moment, index) => ({ ...moment, index }))
                        .slice(Math.max(0, active - 3), active + 1)
                        .reverse()
                        .map((moment) => (
                          <WalletNotification
                            key={`${trade.key}-${moment.index}`}
                            trade={trade}
                            text={moment.text}
                            when={moment.index === active ? "adesso" : "prima"}
                            className="demo-arrive"
                          />
                        ))}
                    </div>
                  </div>
                </PhoneFrame>
              </div>
            </div>
          </div>
        </div>
        <p className="mt-14 max-w-2xl text-sm text-white/75">
          Esempi su iPhone con Apple Wallet; su Android oggi la tessera si apre dal browser e Google Wallet è in arrivo. Inviti,
          auguri e messaggi arrivano solo a chi ha accettato di riceverli.
        </p>
      </div>
    </section>
  );
}
