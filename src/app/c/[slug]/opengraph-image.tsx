import { ImageResponse } from "next/og";
import { emojiDataUrl } from "@/lib/emoji-file";
import { OgCard } from "@/components/og-card";
import { getBusinessBySlug } from "@/lib/business";
import { logoDataUrl } from "@/lib/loyalty";
import { loadFonts } from "@/lib/wallet/images";

export const alt = "Tessera fedeltà digitale";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Anteprima social della pagina di un negozio: la sua tessera, con logo e colori. */
export default async function Image({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const business = await getBusinessBySlug(slug);
  const fonts = await loadFonts();
  if (!business) {
    return new ImageResponse(<div style={{ display: "flex", width: "100%", height: "100%", background: "#0f172a" }} />, { ...size, fonts });
  }
  const { design } = business;
  const logo = business.hasLogo ? await logoDataUrl(business.id) : null;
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
          background: `radial-gradient(circle at 85% 20%, ${design.accentColor} 0%, ${design.backgroundColor} 60%)`,
          color: design.foregroundColor,
          fontFamily: "Outfit",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 560 }}>
          <div style={{ display: "flex", fontSize: 26, letterSpacing: 4, color: design.labelColor }}>TESSERA FEDELTÀ</div>
          <div style={{ display: "flex", fontSize: 64, fontWeight: 500, lineHeight: 1.08, marginTop: 16 }}>{business.name}</div>
          <div style={{ display: "flex", fontSize: 30, marginTop: 24, opacity: 0.85 }}>
            Inquadra il QR in negozio e tieni la tessera nel telefono.
          </div>
          <div style={{ display: "flex", fontSize: 22, marginTop: 34, opacity: 0.7 }}>Fidelity by Bitora</div>
        </div>
        <div style={{ display: "flex", transform: "rotate(-3deg)" }}>
          <OgCard design={design} logo={logo} stamps={Math.min(3, design.goal - 1)} name="Il tuo nome" width={440} emojiSrc={await emojiDataUrl(design.stampEmoji)} />
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
