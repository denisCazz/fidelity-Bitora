"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function DashboardNav({ links, exact = "/dashboard" }: { links: { href: string; label: string }[]; exact?: string }) {
  const pathname = usePathname();
  return (
    <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 text-sm [scrollbar-width:none]">
      {links.map((link) => {
        const active = link.href === exact ? pathname === link.href : pathname.startsWith(link.href);
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`shrink-0 border-b-2 px-3 py-3 ${active ? "border-cta font-medium text-slate-900" : "border-transparent text-muted hover:text-slate-900"}`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
}
