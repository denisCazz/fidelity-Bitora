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

function isPersonalCf(value: string) {
  if (!CF.test(value)) return false;
  const day = Number([...value.slice(9, 11)].map((char) => (OMOCODIA.includes(char) ? OMOCODIA.indexOf(char) : char)).join(""));
  if (!((day >= 1 && day <= 31) || (day >= 41 && day <= 71))) return false;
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

/** «P.IVA» o «C.F.», per mostrare il numero. */
export const taxIdLabel = (value: string) => (parseTaxId(value)?.kind === "cf" ? "C.F." : "P.IVA");
