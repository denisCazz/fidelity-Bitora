import { StampGrid } from "@/components/stamp-grid";
import { BY_BITORA, atStamp, stampsValue, type CardDesign } from "@/lib/card-design";

/** Tessera in stile Wallet con soli stili inline: usata nelle immagini Open Graph (Satori). */
export function OgCard({
  design,
  logo,
  stamps,
  name,
  width = 460,
  emojiSrc = null,
}: {
  design: CardDesign;
  logo: string | null;
  stamps: number;
  name: string;
  width?: number;
  emojiSrc?: string | null;
}) {
  const s = width / 460;
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        width,
        borderRadius: 28 * s,
        background: design.backgroundColor,
        color: design.foregroundColor,
        boxShadow: "0 30px 60px rgba(2,6,23,0.45)",
        border: "1px solid rgba(255,255,255,0.12)",
        overflow: "hidden",
        fontFamily: "Outfit",
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: `${22 * s}px ${26 * s}px 0` }}>
        {logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo} alt="" height={52 * s} style={{ objectFit: "contain", maxWidth: 220 * s }} />
        ) : (
          <div style={{ display: "flex", fontSize: 30 * s, fontWeight: 500 }}>{design.title}</div>
        )}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end" }}>
          <div style={{ display: "flex", fontSize: 15 * s, color: design.labelColor, letterSpacing: 1 }}>{design.stampsLabel}</div>
          <div style={{ display: "flex", fontSize: 30 * s }}>{stampsValue(stamps, design.goal)}</div>
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "center", padding: `${26 * s}px 0 ${8 * s}px` }}>
        <StampGrid design={design} stamps={stamps} scale={1.05 * s} emojiSrc={emojiSrc} />
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", padding: `0 ${22 * s}px`, fontSize: 14 * s, opacity: 0.7 }}>{BY_BITORA}</div>
      <div style={{ display: "flex", justifyContent: "space-between", padding: `${16 * s}px ${26 * s}px ${26 * s}px`, gap: 20 * s }}>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 14 * s, color: design.labelColor }}>CLIENTE</div>
          <div style={{ display: "flex", fontSize: 21 * s }}>{name}</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", maxWidth: 260 * s }}>
          <div style={{ display: "flex", fontSize: 14 * s, color: design.labelColor }}>PREMIO</div>
          <div style={{ display: "flex", fontSize: 19 * s, textAlign: "right" }}>
            {atStamp(design.goal)}: {design.reward}
          </div>
        </div>
      </div>
    </div>
  );
}
