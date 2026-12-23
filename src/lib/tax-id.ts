/** Partita IVA e codice fiscale: controlli formali, usabili anche nel browser. */
export type TaxId = { kind: "vat" | "cf"; value: string };

const VAT = /^\d{11}$/;
// Le cifre possono essere sostituite da lettere (omocodia).
const CF = /^[A-Z]{6}[\dLMNP-V]{2}[ABCDEHLMPRST][\dLMNP-V]{2}[A-Z][\dLMNP-V]{3}[A-Z]$/;
const CF_ODD = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21, 2, 4, 18, 20, 11, 3, 6, 8, 12, 14, 16, 10, 22, 25, 24, 23];
const OMOCODIA = "LMNPQRSTUV";

/** Maiuscole, senza spazi, punti, trattini e «IT» iniziale della partita IVA. */
export function normalizeTaxId(input: string) {
  const value = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  return /^IT\d{11}$/.test(value) ? value.slice(2) : value;
}

function isVat(value: string) {
  if (!VAT.test(value) || value === "00000000000") return false;
  const sum = [...value].reduce((total, char, index) => {
    const digit = Number(char) * (index % 2 === 0 ? 1 : 2);
    return total + (digit > 9 ? digit - 9 : digit);
  }, 0);
  return sum % 10 === 0;
}

const digits = (value: string) => Number([...value].map((char) => (OMOCODIA.includes(char) ? OMOCODIA.indexOf(char) : char)).join(""));

/** Data di nascita esistente e di una persona tra 18 e 110 anni. */
function isAdultBirthDate(value: string) {
  const now = new Date();
  const month = "ABCDEHLMPRST".indexOf(value[8]);
  const rawDay = digits(value.slice(9, 11));
  const day = rawDay > 40 ? rawDay - 40 : rawDay;
  return [1900, 2000].some((century) => {
    const year = century + digits(value.slice(6, 8));
    const born = new Date(Date.UTC(year, month, day));
    if (born.getUTCMonth() !== month || born.getUTCDate() !== day) return false;
    return born <= new Date(Date.UTC(now.getUTCFullYear() - 18, now.getUTCMonth(), now.getUTCDate())) && year >= now.getUTCFullYear() - 110;
  });
}

function isPersonalCf(value: string) {
  if (!CF.test(value)) return false;
  if (!isAdultBirthDate(value)) return false;
  const sum = [...value.slice(0, 15)].reduce((total, char, index) => {
    const position = /\d/.test(char) ? Number(char) : char.charCodeAt(0) - 65;
    return total + (index % 2 === 0 ? CF_ODD[position] : position);
  }, 0);
  return value[15] === String.fromCharCode(65 + (sum % 26));
}

/** Riconosce il numero e ne controlla la cifra o lettera finale; `null` se non è valido. */
export function parseTaxId(input: string): TaxId | null {
  const value = normalizeTaxId(input);
  if (isVat(value)) return { kind: "vat", value };
  if (isPersonalCf(value)) return { kind: "cf", value };
  return null;
}

export const TAX_ID_ERROR = "Partita IVA o codice fiscale non valido: ricontrolla i caratteri.";

const letters = (text: string) => {
  const consonants = text.replace(/[AEIOU]/g, "");
  return { consonants, code: (consonants + text.replace(/[^AEIOU]/g, "") + "XXX").slice(0, 3) };
};
const surnameCode = (text: string) => letters(text).code;
/** Nel nome, con quattro o più consonanti si salta la seconda. */
const firstNameCode = (text: string) => {
  const { consonants, code } = letters(text);
  return consonants.length >= 4 ? consonants[0] + consonants[2] + consonants[3] : code;
};

/**
 * Le prime sei lettere del codice fiscale corrispondono a un nome e cognome
 * presenti nel testo? Vale in entrambi gli ordini e dentro una ragione sociale
 * («Bar Centrale di Mario Rossi»).
 */
export function cfMatchesName(cf: string, text: string) {
  const words = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’`]/g, "")
    .toUpperCase()
    .split(/[^A-Z]+/)
    .filter(Boolean);
  const code = cf.slice(0, 6);
  for (let start = 0; start < words.length; start++) {
    for (let split = start + 1; split < words.length; split++) {
      for (let end = split + 1; end <= words.length; end++) {
        const left = words.slice(start, split).join("");
        const right = words.slice(split, end).join("");
        if (surnameCode(left) + firstNameCode(right) === code || surnameCode(right) + firstNameCode(left) === code) return true;
      }
    }
  }
  return false;
}

export const CF_NAME_ERROR =
  "Il codice fiscale non corrisponde al nome e cognome. Scrivili per intero, compresi i secondi nomi, come sulla tessera sanitaria.";

/** «P.IVA» o «C.F.», per mostrare il numero. */
export const taxIdLabel = (value: string) => (parseTaxId(value)?.kind === "cf" ? "C.F." : "P.IVA");
