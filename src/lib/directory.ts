import { eq } from "drizzle-orm";
import { isBusinessActive } from "@/lib/billing";
import { getBusinessById } from "@/lib/business";
import { atStamp } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";

export type DirectoryEntry = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  address: string;
  reward: string;
  hasLogo: boolean;
  backgroundColor: string;
  foregroundColor: string;
  latitude: number | null;
  longitude: number | null;
};

/** Attività pubblicate, con abbonamento attivo, che hanno scelto di comparire nell'elenco. */
export async function listedBusinesses(): Promise<DirectoryEntry[]> {
  const rows = await getDb().select({ id: businesses.id }).from(businesses).where(eq(businesses.status, "published"));
  const list: DirectoryEntry[] = [];
  for (const { id } of rows) {
    const business = await getBusinessById(id);
    if (!business || !business.design.listed || !isBusinessActive(business)) continue;
    const { design } = business;
    list.push({
      id: business.id,
      slug: business.slug,
      name: business.name,
      tagline: design.tagline,
      address: design.address,
      reward: `${atStamp(design.goal)}: ${design.reward}`,
      hasLogo: business.hasLogo,
      backgroundColor: design.backgroundColor,
      foregroundColor: design.foregroundColor,
      latitude: design.latitude,
      longitude: design.longitude,
    });
  }
  return list.sort((a, b) => a.name.localeCompare(b.name, "it"));
}

/** Attività di un comune, cercato nell'indirizzo (es. «Carmagnola»). */
export function inTown(list: DirectoryEntry[], town: string) {
  const needle = town.toLowerCase();
  return list.filter((entry) => entry.address.toLowerCase().includes(needle));
}
