import Link from "next/link";

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="no-print sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/bitora-mark.png" alt="Bitora" className="h-7 w-auto" />
          <span className="hidden text-lg font-medium min-[380px]:inline">Fidelity</span>
        </Link>
        <nav className="flex min-w-0 items-center gap-2 text-sm">{children}</nav>
      </div>
    </header>
  );
}
