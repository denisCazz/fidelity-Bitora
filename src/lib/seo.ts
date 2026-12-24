import { PRICE_CENTS, TRIAL_DAYS, YEARLY_CENTS } from "@/lib/billing";
import { appUrl } from "@/lib/config";
import { COMPANY } from "@/lib/legal";

/** Dati condivisi per SEO, Open Graph, dati strutturati e GEO. */
export const SITE_NAME = "Fidelity by Bitora";
export const SITE_TAGLINE = "La tessera fedeltà digitale per il tuo negozio";
export const SITE_DESCRIPTION =
  `Crea la tessera fedeltà digitale della tua attività: i clienti inquadrano il QR in negozio e la tengono nel telefono, ` +
  `anche in Apple Wallet e Google Wallet. Timbri, premi e notifiche. ${TRIAL_DAYS} giorni gratis, poi 14,90 € al mese IVA inclusa.`;

/** Sede di Bitora: Carmagnola (TO), Piemonte (coordinate OpenStreetMap). */
export const GEO = {
  locality: "Carmagnola",
  province: "TO",
  region: "Piemonte",
  regionCode: "IT-21",
  postalCode: "10022",
  country: "IT",
  latitude: 44.8456,
  longitude: 7.7193,
};

export const geoMeta = {
  "geo.region": GEO.regionCode,
  "geo.placename": `${GEO.locality} (${GEO.province}), ${GEO.region}`,
  "geo.position": `${GEO.latitude};${GEO.longitude}`,
  ICBM: `${GEO.latitude}, ${GEO.longitude}`,
};

const euro = (cents: number) => (cents / 100).toFixed(2);

export function organizationLd() {
  return {
    "@type": "Organization",
    "@id": `${COMPANY.site}/#organization`,
    name: COMPANY.brand,
    legalName: `${COMPANY.brand} di ${COMPANY.holder}`,
    url: COMPANY.site,
    logo: `${appUrl()}/icon.png`,
    email: COMPANY.email,
    telephone: COMPANY.phone.replace(/\s/g, ""),
    vatID: `IT${COMPANY.vat}`,
    founder: { "@type": "Person", name: COMPANY.holder },
    address: {
      "@type": "PostalAddress",
      addressLocality: GEO.locality,
      addressRegion: GEO.province,
      postalCode: GEO.postalCode,
      addressCountry: GEO.country,
    },
  };
}

export function softwareLd() {
  const base = appUrl();
  return {
    "@type": "SoftwareApplication",
    "@id": `${base}/#software`,
    name: SITE_NAME,
    url: base,
    description: SITE_DESCRIPTION,
    applicationCategory: "BusinessApplication",
    operatingSystem: "Web, iOS, Android",
    inLanguage: "it-IT",
    image: `${base}/opengraph-image`,
    publisher: { "@id": `${COMPANY.site}/#organization` },
    offers: [
      {
        "@type": "Offer",
        name: "Mensile",
        price: euro(PRICE_CENTS),
        priceCurrency: "EUR",
        priceSpecification: { "@type": "UnitPriceSpecification", price: euro(PRICE_CENTS), priceCurrency: "EUR", unitCode: "MON", valueAddedTaxIncluded: true },
      },
      {
        "@type": "Offer",
        name: "Annuale",
        price: euro(YEARLY_CENTS),
        priceCurrency: "EUR",
        priceSpecification: { "@type": "UnitPriceSpecification", price: euro(YEARLY_CENTS), priceCurrency: "EUR", unitCode: "ANN", valueAddedTaxIncluded: true },
      },
    ],
  };
}

export function graph(...items: object[]) {
  return { "@context": "https://schema.org", "@graph": items };
}
