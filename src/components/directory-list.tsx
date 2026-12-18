"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Gift, MapPin, Search } from "lucide-react";
import type { DirectoryEntry } from "@/lib/directory";

export function DirectoryCard({ entry }: { entry: DirectoryEntry }) {
  return (
    <Link href={`/c/${entry.slug}`} className="panel flex gap-4 transition hover:-translate-y-0.5 hover:shadow-md">
      <span
        className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-2xl text-xl font-medium"
        style={{ backgroundColor: entry.backgroundColor, color: entry.foregroundColor }}
      >
        {entry.hasLogo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={`/api/logo/${entry.id}`} alt="" className="size-full object-contain p-1.5" />
        ) : (
          entry.name.slice(0, 1).toUpperCase()
        )}
      </span>
      <span className="min-w-0">
        <span className="block font-medium">{entry.name}</span>
        {entry.address ? (
          <span className="mt-0.5 flex items-start gap-1 text-sm text-muted">
            <MapPin className="mt-0.5 size-3.5 shrink-0" />
            {entry.address}
          </span>
        ) : null}
        <span className="mt-1 flex items-start gap-1 text-sm text-slate-700">
          <Gift className="mt-0.5 size-3.5 shrink-0 text-cta" />
          {entry.reward}
        </span>
      </span>
    </Link>
  );
}

/** Elenco con ricerca per nome o indirizzo. */
export function DirectoryList({ entries }: { entries: DirectoryEntry[] }) {
  const [query, setQuery] = useState("");
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((entry) => `${entry.name} ${entry.address} ${entry.tagline}`.toLowerCase().includes(q));
  }, [entries, query]);

  return (
    <div className="space-y-4">
      <label className="relative block max-w-md">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <input
          type="search"
          className="input pl-9"
          placeholder="Cerca per nome o città"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </label>
      {filtered.length === 0 ? (
        <p className="text-sm text-muted">Nessuna attività trovata.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((entry) => (
            <DirectoryCard key={entry.id} entry={entry} />
          ))}
        </div>
      )}
    </div>
  );
}
