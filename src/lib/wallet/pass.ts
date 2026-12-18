import { PKPass } from "passkit-generator";
import { BY_BITORA, atStamp, hexToRgb, rulesText, stampsValue } from "@/lib/card-design";
import type { BusinessInfo } from "@/lib/business";
import { appUrl } from "@/lib/config";
import type { CardWithCustomer } from "@/lib/db/schema";
import { getWalletConfig } from "./config";
import { renderPassImages } from "./images";

export type PassContext = {
  business: BusinessInfo;
  card: CardWithCustomer;
  /** Logo dell'azienda come data URL, se caricato. */
  logo: string | null;
};

/** URL che lo staff apre inquadrando il QR della tessera: scheda cliente nel pannello. */
export function staffCardUrl(cardId: string) {
  return `${appUrl()}/dashboard/clienti/${cardId}`;
}

export function cardNumber(cardId: string) {
  return cardId.replace(/-/g, "").slice(0, 8).toUpperCase();
}

/** Costruisce il file .pkpass firmato per una tessera. */
export async function buildPass({ business, card, logo }: PassContext) {
  const config = getWalletConfig();
  if (!config.configured) {
    throw new Error("Apple Wallet non configurato: mancano certificati o identificativi");
  }
  const design = business.design;
  const base = appUrl();

  const passJson = {
    formatVersion: 1,
    passTypeIdentifier: config.passTypeId,
    teamIdentifier: config.teamId,
    serialNumber: card.id,
    organizationName: business.name,
    description: `Tessera fedeltà ${business.name}`,
    logoText: logo ? undefined : design.title,
    backgroundColor: hexToRgb(design.backgroundColor),
    foregroundColor: hexToRgb(design.foregroundColor),
    labelColor: hexToRgb(design.labelColor),
    ...(config.webServiceURL ? { webServiceURL: config.webServiceURL, authenticationToken: card.authToken } : {}),
    storeCard: {},
  };

  const images = await renderPassImages(design, card.stamps, logo);
  const pass = new PKPass({ ...images, "pass.json": Buffer.from(JSON.stringify(passJson)) }, config.certificates);

  pass.headerFields.push({
    key: "stamps",
    label: design.stampsLabel.toUpperCase(),
    value: stampsValue(card.stamps, design.goal),
    changeMessage: `${design.stampsLabel}: %@`,
  });

  pass.secondaryFields.push(
    { key: "name", label: "CLIENTE", value: `${card.customer.firstName} ${card.customer.lastName}`.trim() },
    {
      key: "reward",
      label: "PREMIO",
      value: `${atStamp(design.goal)}: ${design.reward}`,
      textAlignment: "PKTextAlignmentRight",
    },
  );

  for (const field of design.customFields.filter((item) => item.placement === "front")) {
    pass.auxiliaryFields.push({ key: `custom-${field.id}`, label: field.label.toUpperCase(), value: field.value });
  }

  // Novità e inviti a tornare solo a chi ha dato il consenso alle promozioni.
  const marketing = Boolean(card.marketingConsentAt);
  if (marketing && card.nudgeText) {
    pass.backFields.push({ key: "nudge", label: "Per te", value: card.nudgeText, changeMessage: "%@" });
  }
  if (marketing && business.news) {
    pass.backFields.push({ key: "news", label: "Novità", value: business.news, changeMessage: "%@" });
  }
  pass.backFields.push(
    { key: "how", label: "Come funziona", value: rulesText(design) },
    { key: "rewards", label: "Premi già ricevuti", value: String(card.rewardsRedeemed) },
  );
  for (const field of design.customFields.filter((item) => item.placement === "back")) {
    pass.backFields.push({ key: `custom-${field.id}`, label: field.label, value: field.value });
  }
  if (design.address) pass.backFields.push({ key: "address", label: "Indirizzo", value: design.address });
  if (design.phone) pass.backFields.push({ key: "phone", label: "Telefono", value: design.phone });
  if (design.website) pass.backFields.push({ key: "website", label: "Sito", value: design.website });
  if (design.instagram) {
    const handle = design.instagram.replace(/^@/, "");
    pass.backFields.push({ key: "instagram", label: "Instagram", value: `https://www.instagram.com/${handle}/` });
  }
  pass.backFields.push(
    {
      key: "card",
      label: "Le tue tessere online",
      value: `${base}/tessere`,
      attributedValue: `<a href="${base}/tessere">Tutte le tue tessere</a>`,
    },
    { key: "serial", label: "Numero tessera", value: cardNumber(card.id) },
    {
      key: "bitora",
      label: "Tessera digitale",
      value: `${BY_BITORA} · bitora.it`,
      attributedValue: `<a href="https://bitora.it">${BY_BITORA}</a>`,
    },
  );

  pass.setBarcodes({
    format: "PKBarcodeFormatQR",
    message: staffCardUrl(card.id),
    messageEncoding: "iso-8859-1",
    altText: cardNumber(card.id),
  });

  if (design.latitude != null && design.longitude != null) {
    pass.setLocations({
      latitude: design.latitude,
      longitude: design.longitude,
      relevantText: `Sei vicino a ${business.name}: mostra la tua tessera ✨`,
    });
  }

  return pass.getAsBuffer();
}
