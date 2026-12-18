import type { MetadataRoute } from "next";
import { eq } from "drizzle-orm";
import { appUrl, hasDatabase } from "@/lib/config";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";

export const dynamic = "force-dynamic";

/** Pagine pubbliche e pagine dei negozi con la tessera pubblicata. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = appUrl();
  const pages: MetadataRoute.Sitemap = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/negozi`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/carmagnola`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/attivita`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/registrati`, changeFrequency: "monthly", priority: 0.7 },
    { url: `${base}/tessere`, changeFrequency: "monthly", priority: 0.5 },
    { url: `${base}/accedi`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/cookie`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/termini`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/dpa`, changeFrequency: "yearly", priority: 0.2 },
  ];
  if (!hasDatabase()) return pages;
  try {
    const shops = await getDb()
      .select({ slug: businesses.slug, updatedAt: businesses.updatedAt })
      .from(businesses)
      .where(eq(businesses.status, "published"));
    return [
      ...pages,
      ...shops.map((shop) => ({ url: `${base}/c/${shop.slug}`, lastModified: shop.updatedAt, changeFrequency: "monthly" as const, priority: 0.6 })),
    ];
  } catch {
    return pages;
  }
}
