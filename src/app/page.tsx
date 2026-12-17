import Link from "next/link";
import { Paintbrush, Printer, Smartphone, Stamp } from "lucide-react";
import { CardPreview } from "@/components/card-preview";
import { SiteHeader } from "@/components/site-header";
import { defaultDesign } from "@/lib/card-design";

const steps = [
  { icon: Paintbrush, title: "Configura la tessera", text: "Nome, logo, colori, timbri, premio e i campi che vuoi mostrare." },
  { icon: Printer, title: "Stampa il QR", text: "Appendi il poster in negozio: è pronto appena pubblichi la tessera." },
  { icon: Smartphone, title: "I clienti la scaricano", text: "Inquadrano il QR, accedono con la loro email e aggiungono la tessera ad Apple Wallet. Con un solo account ritrovano le tessere di tutti i negozi." },
  { icon: Stamp, title: "Timbri in un tocco", text: "Inquadri il QR della tessera del cliente e aggiungi il timbro. Il Wallet si aggiorna da solo." },
];

export default function Home() {
  const design = { ...defaultDesign("Il tuo negozio"), title: "Il tuo negozio", reward: "un caffè omaggio" };
  return (
    <>
      <SiteHeader>
        <Link href="/tessere" className="hidden px-2 text-muted hover:text-slate-900 sm:inline">
          Le mie tessere
        </Link>
        <Link href="/accedi" className="btn btn-ghost">
          Accedi
        </Link>
        <Link href="/registrati" className="btn btn-primary">
          Crea la tua tessera
        </Link>
      </SiteHeader>
      <main className="mx-auto max-w-6xl px-4 py-12 sm:py-20">
        <section className="grid items-center gap-12 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="text-sm font-medium uppercase tracking-widest text-cta">Fidelity by Bitora</p>
            <h1 className="mt-3 text-4xl leading-tight font-medium sm:text-5xl">
              La tessera fedeltà della tua attività, nel Wallet dei tuoi clienti.
            </h1>
            <p className="mt-5 text-lg text-muted">
              Niente cartoncini da perdere: configuri la tessera in pochi minuti, stampi il QR e i
              clienti la aggiungono ad Apple Wallet. Timbri, premi e messaggi arrivano direttamente sul
              loro telefono.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/registrati" className="btn btn-primary">
                Inizia gratis
              </Link>
              <Link href="/accedi" className="btn btn-ghost">
                Ho già un account
              </Link>
            </div>
          </div>
          <CardPreview design={design} logoUrl={null} stamps={6} />
        </section>

        <section className="mt-20 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={step.title} className="panel">
              <step.icon className="size-6 text-cta" />
              <p className="mt-3 font-medium">
                {index + 1}. {step.title}
              </p>
              <p className="mt-1 text-sm text-muted">{step.text}</p>
            </div>
          ))}
        </section>
      </main>
      <footer className="border-t border-line py-8 text-center text-sm text-muted">
        Fidelity by <a href="https://bitora.it" className="font-medium text-slate-800">Bitora</a>
      </footer>
    </>
  );
}
