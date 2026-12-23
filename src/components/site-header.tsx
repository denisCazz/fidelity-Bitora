import Link from "next/link";
import { Wordmark } from "@/components/wordmark";

export function SiteHeader({ children }: { children?: React.ReactNode }) {
  return (
    <header className="no-print sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2">
          <Wordmark />
        </Link>
        <nav className="flex min-w-0 items-center gap-2 text-sm">{children}</nav>
      </div>
    </header>
  );
}
