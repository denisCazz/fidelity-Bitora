"use client";

import { Check } from "lucide-react";
import { CardPreview } from "@/components/card-preview";
import { QrCode } from "@/components/qr-code";
import { useTrade } from "@/components/trade-context";

const URL = "https://fidelity.bitora.it";

/** Le tre cose che fa il negozio, mostrate con gli oggetti veri: tessera, poster, timbro. */
export function TradeSteps() {
  const { trade } = useTrade();
  const { design, ground, ink, stamps, customer } = trade;
  const stage = "flex h-[340px] items-center justify-center";

  return (
    <section className="overflow-hidden transition-colors duration-500" style={{ background: ground, color: ink }}>
      <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
        <h2 className="title-hero max-w-3xl">A te restano tre cose da fare.</h2>
        <ol className="mt-12 grid gap-14 md:grid-cols-3 md:gap-8">
          <li>
            <div className={stage} aria-hidden="true">
              <div className="h-[330px] w-[250px] -rotate-3">
                <div className="w-[340px] origin-top-left scale-[0.735]">
                  <CardPreview design={design} logoUrl={null} stamps={stamps} customerName={customer} qrValue={URL} />
                </div>
              </div>
            </div>
            <Caption step={1} title="Crei la tessera" text="Logo, colori, premio. L'anteprima cambia mentre scegli." />
          </li>
          <li>
            <div className={stage} aria-hidden="true">
              <div className="flex w-[230px] rotate-2 flex-col items-center gap-4 rounded-md bg-white px-5 py-6 text-center shadow-2xl">
                <p className="text-lg leading-none font-bold">{design.title}</p>
                <p className="text-xl leading-tight font-bold">Inquadra il QR e ottieni la tua tessera</p>
                <QrCode value={URL} className="size-32" />
                <p className="text-sm font-medium">Premio: {design.reward}</p>
              </div>
            </div>
            <Caption step={2} title="Appendi il QR" text="Il poster esce già pronto. Lo stampi e lo metti alla cassa." />
          </li>
          <li>
            <div className={stage} aria-hidden="true">
              <div className="w-[250px] -rotate-2 rounded-[32px] p-5 text-white shadow-2xl" style={{ background: ink }}>
                <p className="text-xl font-bold">{customer}</p>
                <p className="mt-6 text-[88px] leading-none font-bold tracking-tighter" style={{ color: ground }}>
                  {stamps + 1}<span className="text-4xl">/{design.goal}</span>
                </p>
                <p className="mt-6 flex items-center justify-center gap-2 rounded-full bg-white py-3 font-bold" style={{ color: ink }}>
                  <Check className="size-5" /> Timbro dato
                </p>
              </div>
            </div>
            <Caption step={3} title="Dai i timbri" text="Inquadri la tessera con il tuo telefono. La cassa resta quella che hai." />
          </li>
        </ol>
      </div>
    </section>
  );
}

function Caption({ step, title, text }: { step: number; title: string; text: string }) {
  return (
    <div className="mt-6 border-t-4 border-current pt-4">
      <h3 className="text-2xl font-bold tracking-tight">{step}. {title}</h3>
      <p className="mt-1 text-lg leading-snug">{text}</p>
    </div>
  );
}
