import { z } from "zod";

/**
 * Configurazione della tessera di un'azienda: aspetto, regole e campi.
 * Salvata nella colonna JSON `businesses.design`. Usata sia dall'anteprima
 * web sia dal pass Apple Wallet, così le due cose restano identiche.
 */

export const STAMP_ICONS = ["star", "heart", "coffee", "scissors", "flower", "check"] as const;
export type StampIcon = (typeof STAMP_ICONS)[number];

export const STAMP_ICON_LABELS: Record<StampIcon, string> = {
  star: "Stella",
  heart: "Cuore",
  coffee: "Tazza",
  scissors: "Forbici",
  flower: "Fiore",
  check: "Spunta",
};

type IconShape =
  | { kind: "path"; d: string; fill?: boolean }
  | { kind: "circle"; cx: number; cy: number; r: number; fill?: boolean };

/** Icone su viewBox 24x24: forme piene o tratti, disegnabili sia nel browser sia nelle immagini del pass. */
export const STAMP_ICON_SHAPES: Record<StampIcon, IconShape[]> = {
  star: [{ kind: "path", fill: true, d: "M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z" }],
  heart: [
    {
      kind: "path",
      fill: true,
      d: "M12 20.5s-7.5-4.6-9.3-9.2C1.4 8 3.4 4.5 6.9 4.5c2 0 3.6 1.1 5.1 3 1.5-1.9 3.1-3 5.1-3 3.5 0 5.5 3.5 4.2 6.8-1.8 4.6-9.3 9.2-9.3 9.2z",
    },
  ],
  coffee: [
    { kind: "path", d: "M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" },
    { kind: "path", d: "M16 10h1.5a2.5 2.5 0 0 1 0 5H16" },
    { kind: "path", d: "M8 3.5v2.5M12 3.5v2.5" },
  ],
  scissors: [
    { kind: "circle", cx: 6, cy: 6, r: 3 },
    { kind: "circle", cx: 6, cy: 18, r: 3 },
    { kind: "path", d: "M8.2 8.2L20 20M8.2 15.8L20 4" },
  ],
  flower: [
    { kind: "circle", cx: 12, cy: 6.5, r: 3.6, fill: true },
    { kind: "circle", cx: 17.2, cy: 10.4, r: 3.6, fill: true },
    { kind: "circle", cx: 15.2, cy: 16.6, r: 3.6, fill: true },
    { kind: "circle", cx: 8.8, cy: 16.6, r: 3.6, fill: true },
    { kind: "circle", cx: 6.8, cy: 10.4, r: 3.6, fill: true },
  ],
  check: [{ kind: "path", d: "M5 12.5l4.5 4.5L19 7.5" }],
};

/** Regalo: sempre sull'ultima casella. */
export const GIFT_SHAPES: IconShape[] = [
  { kind: "path", d: "M3.5 9h17v11.5h-17z" },
  { kind: "path", d: "M2.5 6h19v3.5h-19z" },
  { kind: "path", d: "M12 6v14.5" },
  { kind: "path", d: "M12 6c-1.5-3-5-3.5-5-1.3C7 6 9.5 6 12 6zm0 0c1.5-3 5-3.5 5-1.3C17 6 14.5 6 12 6z" },
];

const hex = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Colore non valido");

const text = (max: number) => z.string().trim().max(max);

export const FIELD_PLACEMENTS = ["front", "back"] as const;
export const SIGNUP_MODES = ["required", "optional", "off"] as const;
export const MAX_CUSTOM_FIELDS = 6;
export const MAX_FRONT_FIELDS = 2;

export const customFieldSchema = z.object({
  id: z.string().trim().min(1).max(40),
  label: text(30).min(1),
  value: text(200).min(1),
  placement: z.enum(FIELD_PLACEMENTS),
});
export type CustomField = z.infer<typeof customFieldSchema>;

export const cardDesignSchema = z
  .object({
    title: text(24).min(1),
    tagline: text(160),
    backgroundColor: hex,
    foregroundColor: hex,
    labelColor: hex,
    accentColor: hex,
    stampIcon: z.enum(STAMP_ICONS),
    /** Emoji al posto dell'icona; vuoto = si usa stampIcon. */
    stampEmoji: text(40).default(""),
    stampsLabel: text(16).min(1),
    goal: z.number().int().min(2).max(20),
    reward: text(80).min(1),
    rules: text(300),
    customFields: z.array(customFieldSchema).max(MAX_CUSTOM_FIELDS),
    signupFields: z.object({
      phone: z.enum(SIGNUP_MODES),
      birthday: z.enum(SIGNUP_MODES),
    }),
    refillDays: z.number().int().min(0).max(365),
    refillMessage: text(200),
    birthdayEnabled: z.boolean(),
    birthdayMessage: text(200),
    birthdayStamps: z.number().int().min(0).max(3),
    listed: z.boolean(),
    website: text(200),
    instagram: text(60),
    phone: text(40),
    address: text(160),
    latitude: z.number().min(-90).max(90).nullable(),
    longitude: z.number().min(-180).max(180).nullable(),
  })
  .refine((design) => design.customFields.filter((field) => field.placement === "front").length <= MAX_FRONT_FIELDS, {
    message: `Al massimo ${MAX_FRONT_FIELDS} campi sul fronte`,
    path: ["customFields"],
  });

export type CardDesign = z.infer<typeof cardDesignSchema>;

export function defaultDesign(businessName: string): CardDesign {
  return {
    title: businessName.slice(0, 24),
    tagline: "Raccogli i timbri a ogni visita e ricevi un premio.",
    backgroundColor: "#0f172a",
    foregroundColor: "#f8fafc",
    labelColor: "#7dd3fc",
    accentColor: "#0ea5e9",
    stampIcon: "star",
    stampEmoji: "",
    stampsLabel: "TIMBRI",
    goal: 10,
    reward: "un omaggio",
    rules: "",
    customFields: [],
    signupFields: { phone: "optional", birthday: "off" },
    refillDays: 0,
    refillMessage: "{nome}, è da un po' che non ci vediamo: ti aspettiamo!",
    birthdayEnabled: false,
    birthdayMessage: "Buon compleanno {nome}! 🎂 Passa a trovarci, abbiamo un pensiero per te.",
    birthdayStamps: 0,
    listed: true,
    website: "",
    instagram: "",
    phone: "",
    address: "",
    latitude: null,
    longitude: null,
  };
}

/** Unisce un design salvato con i valori di default (campi aggiunti in versioni successive). */
export function normalizeDesign(raw: unknown, businessName: string): CardDesign {
  const base = defaultDesign(businessName);
  const merged = { ...base, ...(raw && typeof raw === "object" ? raw : {}) } as CardDesign;
  merged.signupFields = { ...base.signupFields, ...(merged.signupFields ?? {}) };
  const parsed = cardDesignSchema.safeParse(merged);
  return parsed.success ? parsed.data : base;
}

/** «Al 10° timbro», ma «All'8°» e «All'11°» (otto e undici iniziano per vocale). */
export function atStamp(goal: number, capital = true) {
  const art = goal === 8 || goal === 11 ? "all'" : "al ";
  return `${capital ? art[0].toUpperCase() + art.slice(1) : art}${goal}° timbro`;
}

export function rulesText(design: CardDesign) {
  return design.rules.trim() || `Ogni visita vale un timbro. ${atStamp(design.goal)} ricevi ${design.reward}.`;
}

export function stampsValue(stamps: number, goal: number) {
  return stamps >= goal ? "Premio pronto 🎁" : `${stamps}/${goal}`;
}

export function hexToRgb(value: string) {
  const n = Number.parseInt(value.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
}

/** Il nome per l'invito a tornare: {nome} → nome del cliente. */
export function fillTemplate(template: string, firstName: string) {
  return template.replace(/\{nome\}/gi, firstName);
}

export const BY_BITORA = "by Bitora";
