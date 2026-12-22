import { DemoVideo } from "@/components/demo-video";
import { JsonLd } from "@/components/json-ld";
import { LegalFooter } from "@/components/legal-footer";
import { PublicHeader } from "@/components/public-header";
import { TradeProvider } from "@/components/trade-context";
import { TradeHero } from "@/components/trade-hero";
import { TradePrice } from "@/components/trade-price";
import { TradeSteps } from "@/components/trade-steps";
import { TradeStory } from "@/components/trade-story";
import { PRICE_CENTS, PRICE_LABEL, TRIAL_DAYS, YEARLY_LABEL } from "@/lib/billing";
import { appUrl } from "@/lib/config";
import { SITE_DESCRIPTION, SITE_NAME, graph, organizationLd, softwareLd } from "@/lib/seo";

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
    <TradeProvider>
      <JsonLd data={homeLd()} />
      <PublicHeader />
      <TradeHero trialDays={TRIAL_DAYS} />
      <main>
        <TradeStory />
        <div className="mx-auto max-w-6xl px-4 py-20 sm:py-28">
          <DemoVideo title="Dal QR al timbro, passo per passo" text="36 secondi, con audio. L'esempio è la Sartoria Kristina di Carmagnola." />
        </div>
        <TradeSteps />
        <TradePrice priceCents={PRICE_CENTS} priceLabel={PRICE_LABEL} yearlyLabel={YEARLY_LABEL} trialDays={TRIAL_DAYS} />
      </main>
      <LegalFooter />
    </TradeProvider>
  );
}
