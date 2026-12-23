import type { MetadataRoute } from "next";
import { appUrl } from "@/lib/config";

export default function robots(): MetadataRoute.Robots {
  const base = appUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        // Aree private e pagine personali: niente indicizzazione.
        disallow: ["/dashboard", "/admin", "/api/", "/accetta-termini", "/invito/", "/nuova-password", "/c/*/tessera"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}
