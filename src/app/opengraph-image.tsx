import { ImageResponse } from "next/og";
import { OgCard } from "@/components/og-card";
import { PRICE_LABEL, TRIAL_DAYS } from "@/lib/billing";
import { TRADES } from "@/lib/trades";
import { loadFonts } from "@/lib/wallet/images";

export const alt = "Fidelity by Bitora: la tessera fedeltà digitale per il tuo negozio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Anteprima social del sito (Open Graph e Twitter). */
export default async function Image() {
  const { design, ground, ink } = TRADES[0];
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "space-between",
          padding: "0 80px",
          background: ground,
          color: ink,
          fontFamily: "Outfit",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 600 }}>
          <div style={{ display: "flex", fontSize: 68, fontWeight: 500, lineHeight: 1.04, letterSpacing: -2 }}>
            Se avessi un negozio, i clienti li farei tornare così.
          </div>
          <div style={{ display: "flex", fontSize: 30, marginTop: 28 }}>
            {`La tessera fedeltà nel telefono. ${TRIAL_DAYS} giorni gratis, poi ${PRICE_LABEL} al mese.`}
          </div>
          <div style={{ display: "flex", fontSize: 28, fontWeight: 500, marginTop: 30 }}>fidelity.bitora.it</div>
        </div>
        <div style={{ display: "flex", transform: "rotate(-4deg)" }}>
          <OgCard design={design} logo={null} stamps={5} name="Giulia Neri" width={420} />
        </div>
      </div>
    ),
    { ...size, fonts: await loadFonts() },
  );
}
