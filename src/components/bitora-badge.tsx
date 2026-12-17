/** Firma "by Bitora": sempre presente su tessera, pagine pubbliche e poster. */
export function BitoraBadge({ className = "", tone = "dark" }: { className?: string; tone?: "dark" | "light" }) {
  return (
    <a
      href="https://bitora.it"
      target="_blank"
      rel="noreferrer"
      className={`inline-flex items-center gap-1.5 text-xs ${tone === "dark" ? "text-slate-500" : "text-white/70"} ${className}`}
    >
      <span>by</span>
      <span className={`font-medium tracking-wide ${tone === "dark" ? "text-slate-800" : "text-white"}`}>Bitora</span>
    </a>
  );
}
