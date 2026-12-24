export type Scan = { kind: "card"; id: string } | { kind: "poster" } | { kind: "other" };

/** Cosa c'è nel QR inquadrato: tessera di un cliente, poster del negozio o altro. */
export function parseScan(text: string): Scan {
  const id = /\/dashboard\/clienti\/([\w-]{1,64})\/?$/.exec(text.trim())?.[1];
  if (id) return { kind: "card", id };
  return /\/c\/[\w-]+/.test(text) ? { kind: "poster" } : { kind: "other" };
}
