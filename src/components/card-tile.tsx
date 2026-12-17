import Link from "next/link";
import { stampsValue, type CardDesign } from "@/lib/card-design";
import { StampGrid } from "@/components/stamp-grid";

/** Tessera in formato compatto per l'elenco "Le mie tessere". */
export function CardTile({
  href,
  name,
  design,
  logoUrl,
  stamps,
}: {
  href: string;
  name: string;
  design: CardDesign;
  logoUrl: string | null;
  stamps: number;
}) {
  return (
    <Link
      href={href}
      className="block overflow-hidden rounded-[18px] shadow-md ring-1 ring-black/5 transition hover:-translate-y-0.5 hover:shadow-lg"
      style={{ background: design.backgroundColor, color: design.foregroundColor }}
    >
      <div className="flex items-center justify-between gap-3 px-4 pt-3">
        {logoUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logoUrl} alt={name} className="h-8 max-w-[150px] object-contain" />
        ) : (
          <span className="truncate text-lg font-medium">{design.title}</span>
        )}
        <span className="text-right">
          <span className="block text-[10px] font-medium uppercase tracking-wide" style={{ color: design.labelColor }}>
            {design.stampsLabel}
          </span>
          <span className="text-lg leading-tight">{stampsValue(stamps, design.goal)}</span>
        </span>
      </div>
      <div className="flex justify-center px-4 py-4">
        <StampGrid design={design} stamps={stamps} scale={0.6} />
      </div>
      <div className="flex items-center justify-between px-4 pb-3 text-xs">
        <span className="opacity-80">{name}</span>
        <span className="opacity-70">by Bitora</span>
      </div>
    </Link>
  );
}
