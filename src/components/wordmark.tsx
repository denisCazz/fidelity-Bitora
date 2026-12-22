/** Una «i» con il puntino a timbro. */
function StampedI() {
  return (
    <span className="relative">
      ı<span className="absolute top-[0.17em] left-1/2 size-[0.24em] -translate-x-1/2 rounded-full bg-cta" />
    </span>
  );
}

/** Nome del prodotto scritto, al posto del logo. */
export function Wordmark({ className = "text-2xl" }: { className?: string }) {
  return (
    <span className={`inline-flex items-baseline gap-1.5 whitespace-nowrap ${className}`}>
      <span className="sr-only">Fidelity by Bitora</span>
      <span aria-hidden="true" className="leading-none font-extrabold tracking-[-0.03em]">
        F<StampedI />del<StampedI />ty
      </span>
      <span aria-hidden="true" className="hidden text-xs font-medium text-muted min-[420px]:inline">
        by Bitora
      </span>
    </span>
  );
}
