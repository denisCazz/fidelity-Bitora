import { BY_BITORA, stampsValue, type CardDesign } from "@/lib/card-design";
import { StampGrid } from "@/components/stamp-grid";

/**
 * Tessera come appare in Apple Wallet: intestazione, strip con i timbri,
 * campi del fronte e (facoltativo) il QR da mostrare in cassa.
 */
export function CardPreview({
  design,
  logoUrl,
  stamps = 3,
  customerName = "Mario Rossi",
  qrSvg,
  cardNumber,
}: {
  design: CardDesign;
  logoUrl: string | null;
  stamps?: number;
  customerName?: string;
  qrSvg?: string;
  cardNumber?: string;
}) {
  const front = design.customFields.filter((field) => field.placement === "front");
  const label = { color: design.labelColor };

  return (
    <div
      className="mx-auto w-full max-w-[360px] overflow-hidden rounded-[18px] shadow-xl ring-1 ring-black/5"
      style={{ background: design.backgroundColor, color: design.foregroundColor }}
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-3 pb-2">
        <div className="flex min-w-0 items-center gap-2">
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoUrl} alt="" className="h-9 max-w-[150px] object-contain" />
          ) : (
            <span className="truncate text-lg font-medium">{design.title}</span>
          )}
        </div>
        <div className="text-right">
          <p className="text-[10px] font-medium uppercase tracking-wide" style={label}>
            {design.stampsLabel}
          </p>
          <p className="text-lg leading-tight">{stampsValue(stamps, design.goal)}</p>
        </div>
      </div>

      <div className="relative flex aspect-[375/144] items-center justify-center" style={{ background: design.backgroundColor }}>
        <div className="origin-center scale-[0.9]">
          <StampGrid design={design} stamps={stamps} scale={0.9} />
        </div>
        <span className="absolute right-2.5 bottom-1.5 text-[10px] opacity-70">{BY_BITORA}</span>
      </div>

      <div className="grid grid-cols-2 gap-3 px-4 pt-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-wide" style={label}>
            Cliente
          </p>
          <p className="truncate text-sm">{customerName}</p>
        </div>
        <div className="min-w-0 text-right">
          <p className="text-[10px] font-medium uppercase tracking-wide" style={label}>
            Premio
          </p>
          <p className="text-sm">
            Al {design.goal}° timbro: {design.reward}
          </p>
        </div>
      </div>

      {front.length > 0 ? (
        <div className="grid grid-cols-2 gap-3 px-4 pt-3">
          {front.map((field, index) => (
            <div key={field.id} className={`min-w-0 ${index === 1 ? "text-right" : ""}`}>
              <p className="text-[10px] font-medium uppercase tracking-wide" style={label}>
                {field.label}
              </p>
              <p className="text-sm break-words">{field.value}</p>
            </div>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col items-center gap-1 px-4 pt-4 pb-4">
        <div className="rounded-lg bg-white p-2">
          {qrSvg ? (
            <div className="size-28 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qrSvg }} />
          ) : (
            <div className="grid size-28 grid-cols-6 gap-0.5 p-1 opacity-80" aria-hidden="true">
              {Array.from({ length: 36 }, (_, index) => (
                <span key={index} className={(index * 7) % 3 === 0 || index % 5 === 0 ? "bg-black" : "bg-white"} />
              ))}
            </div>
          )}
        </div>
        {cardNumber ? <p className="text-[11px] opacity-80">{cardNumber}</p> : null}
      </div>
    </div>
  );
}
