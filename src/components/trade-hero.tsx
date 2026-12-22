"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Pause, Play } from "lucide-react";
import { PhoneFrame, SCENES } from "@/components/phone-scenes";
import { useTrade } from "@/components/trade-context";
import { TRADES, type Trade } from "@/lib/trades";

const SCENE_MS = 3_600;

/** Apertura della home: «Se avessi un…» con il telefono che mostra il percorso del cliente. */
export function TradeHero({ trialDays }: { trialDays: number }) {
  const { trade, setTrade } = useTrade();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const { Scene } = SCENES[step];

  useEffect(() => {
    if (!playing || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setTimeout(() => setStep((step + 1) % SCENES.length), SCENE_MS);
    return () => clearTimeout(timer);
  }, [playing, step, trade]);

  function pickTrade(next: Trade) {
    setTrade(next);
    setStep(0);
  }

  return (
    <section className="overflow-hidden transition-colors duration-500" style={{ background: trade.ground, color: trade.ink }}>
      <div className="mx-auto grid max-w-6xl gap-10 px-4 pt-10 pb-12 sm:pt-16 lg:grid-cols-[1.15fr_1fr] lg:items-center lg:gap-14">
        <div>
          <h1 className="title-hero min-h-[3em]">Se avessi {trade.phrase}, i clienti li farei tornare così.</h1>
          <div className="mt-6 flex flex-wrap gap-2" role="group" aria-label="Scegli la tua attività">
            {TRADES.map((item) => (
              <button
                key={item.key}
                type="button"
                aria-pressed={item.key === trade.key}
                onClick={() => pickTrade(item)}
                className="rounded-full border-2 border-current px-4 py-2 text-sm font-semibold"
                style={item.key === trade.key ? { background: trade.ink, borderColor: trade.ink, color: "#fff" } : undefined}
              >
                {item.label}
              </button>
            ))}
          </div>
          <p className="mt-7 max-w-lg text-lg leading-relaxed">
            Una tessera fedeltà digitale con il tuo nome, che i clienti tengono nel telefono. Raccolgono i timbri, ricevono le
            notifiche e tornano per il premio.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href="/registrati" className="btn btn-lg text-white" style={{ background: trade.ink }}>
              Prova {trialDays} giorni gratis
            </Link>
            <Link href="/tessere" className="btn btn-lg underline underline-offset-4">
              Sono un cliente
            </Link>
          </div>
          <p className="mt-3 text-sm">Non serve la carta di credito. Disdici quando vuoi.</p>
        </div>

        <div className="flex flex-col items-center gap-7 sm:flex-row sm:justify-center lg:justify-end">
          <div aria-hidden="true">
            <PhoneFrame>
              <Scene key={`${trade.key}-${step}`} trade={trade} />
            </PhoneFrame>
          </div>
          <div className="w-full max-w-[282px] sm:w-48">
            <ol className="grid grid-cols-2 gap-x-4 gap-y-3 sm:block sm:space-y-4">
              {SCENES.map((scene, index) => (
                <li key={scene.title}>
                  <button
                    type="button"
                    aria-current={index === step ? "step" : undefined}
                    onClick={() => {
                      setStep(index);
                      setPlaying(false);
                    }}
                    className="block w-full border-t-4 pt-2 text-left"
                    style={{ borderColor: index === step ? trade.ink : `${trade.ink}40` }}
                  >
                    <span className="block font-bold">{index + 1}. {scene.title}</span>
                    <span className="mt-0.5 hidden text-sm leading-snug sm:block">{scene.text}</span>
                  </button>
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => setPlaying(!playing)} className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold motion-reduce:hidden">
              {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
              {playing ? "Ferma" : "Riprendi"}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
