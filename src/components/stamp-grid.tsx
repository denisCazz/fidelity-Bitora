import { emojiUrl } from "@/lib/emoji";
import { GIFT_SHAPES, STAMP_ICON_SHAPES, type CardDesign } from "@/lib/card-design";

/**
 * Griglia dei timbri. Solo stili inline e flex: la stessa griglia è usata
 * nell'anteprima web e nelle immagini del pass Apple Wallet (generate con Satori).
 */

type Shapes = (typeof GIFT_SHAPES)[number][];

export function ShapeIcon({ shapes, size, color, className }: { shapes: Shapes; size: number; color: string; className?: string }) {
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 24 24">
      {shapes.map((shape, index) =>
        shape.kind === "path" ? (
          <path
            key={index}
            d={shape.d}
            fill={shape.fill ? color : "none"}
            stroke={shape.fill ? "none" : color}
            strokeWidth={1.8}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <circle
            key={index}
            cx={shape.cx}
            cy={shape.cy}
            r={shape.r}
            fill={shape.fill ? color : "none"}
            stroke={shape.fill ? "none" : color}
            strokeWidth={1.8}
          />
        ),
      )}
    </svg>
  );
}

export function StampGrid({
  design,
  stamps,
  scale = 1,
  emojiSrc = design.stampEmoji ? emojiUrl(design.stampEmoji) : null,
}: {
  design: CardDesign;
  stamps: number;
  scale?: number;
  /** Immagine dell'emoji: nel browser basta l'indirizzo, nelle immagini generate serve un data URL (null = icona). */
  emojiSrc?: string | null;
}) {
  const goal = design.goal;
  const perRow = goal <= 6 ? goal : Math.ceil(goal / 2);
  const rows: number[][] = [];
  for (let start = 0; start < goal; start += perRow) {
    rows.push(Array.from({ length: Math.min(perRow, goal - start) }, (_, i) => start + i));
  }
  const dot = Math.min(44, Math.floor(300 / perRow)) * scale;
  const filled = Math.min(stamps, goal);
  const empty = `${design.foregroundColor}33`;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10 * scale }}>
      {rows.map((row, rowIndex) => (
        <div key={rowIndex} style={{ display: "flex", gap: 12 * scale }}>
          {row.map((index) => {
            const isFilled = index < filled;
            const isReward = index === goal - 1;
            const iconColor = isFilled ? design.backgroundColor : design.labelColor;
            return (
              <div
                key={index}
                data-n={index + 1}
                style={{
                  display: "flex",
                  width: dot,
                  height: dot,
                  borderRadius: dot,
                  alignItems: "center",
                  justifyContent: "center",
                  background: isFilled ? design.accentColor : empty,
                  border: `${2 * scale}px solid ${isFilled ? design.accentColor : design.labelColor}`,
                }}
              >
                {isReward ? (
                  <ShapeIcon shapes={GIFT_SHAPES} size={dot * 0.55} color={iconColor} />
                ) : isFilled && emojiSrc ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={emojiSrc} className="stamp-icon" src={emojiSrc} alt="" width={dot * 0.62} height={dot * 0.62} />
                ) : isFilled ? (
                  <ShapeIcon key={design.stampIcon} className="stamp-icon" shapes={STAMP_ICON_SHAPES[design.stampIcon]} size={dot * 0.55} color={iconColor} />
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
