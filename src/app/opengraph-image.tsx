import { ImageResponse } from "next/og";
import { OgCard } from "@/components/og-card";
import { PRICE_LABEL, TRIAL_DAYS } from "@/lib/billing";
import { defaultDesign } from "@/lib/card-design";
import { loadFonts } from "@/lib/wallet/images";

export const alt = "Fidelity by Bitora: la tessera fedeltà digitale per il tuo negozio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Anteprima social del sito (Open Graph e Twitter). */
export default async function Image() {
  const design = {
    ...defaultDesign("Sartoria Kristina"),
    backgroundColor: "#fafaf9",
    foregroundColor: "#1c1917",
    labelColor: "#4a646c",
    accentColor: "#4a646c",
    stampIcon: "scissors" as const,
    goal: 8,
    reward: "un orlo in omaggio",
  };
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
          background: "radial-gradient(circle at 85% 15%, #0c4a6e 0%, #0f172a 55%)",
          color: "white",
          fontFamily: "Outfit",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 600 }}>
          <div style={{ display: "flex", fontSize: 26, color: "#7dd3fc", letterSpacing: 4 }}>FIDELITY BY BITORA</div>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 500, lineHeight: 1.08, marginTop: 18 }}>
            La tessera fedeltà nel telefono dei tuoi clienti
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#cbd5e1", marginTop: 26 }}>
            {`${TRIAL_DAYS} giorni gratis · poi ${PRICE_LABEL} al mese`}
          </div>
          <div style={{ display: "flex", fontSize: 26, color: "#7dd3fc", marginTop: 34 }}>fidelity.bitora.it</div>
        </div>
        <div style={{ display: "flex", transform: "rotate(-4deg)" }}>
          <OgCard design={design} logo={null} stamps={5} name="Giulia" width={420} />
        </div>
      </div>
    ),
    { ...size, fonts: await loadFonts() },
  );
}
