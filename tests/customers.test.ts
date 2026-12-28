import { beforeAll, describe, expect, it } from "vitest";
import { cardRows } from "@/lib/card-rows";
import { checkHealth } from "@/lib/health";
import { searchBusinessCards } from "@/lib/loyalty";
import { getDb } from "@/lib/db";
import { sql } from "drizzle-orm";
import { makeBusiness, makeCard } from "./helpers";

describe("ricerca clienti", () => {
  let shop = "";
  const names = async (query: string) =>
    (await searchBusinessCards(shop, query, { limit: 50, offset: 0 })).cards.map((card) => card.customer.firstName).sort();

  beforeAll(async () => {
    shop = (await makeBusiness()).id;
    const other = (await makeBusiness()).id;
    await makeCard(shop, {}, { firstName: "Mario", lastName: "Rossi", phone: "333 1234567" });
    await makeCard(shop, {}, { firstName: "Niccolò", lastName: "Verdi", email: "nico_verdi@example.com" });
    await makeCard(shop, {}, { firstName: "Sara", lastName: "100% Sconti!" });
    await makeCard(other, {}, { firstName: "Mario", lastName: "Altro" });
  });

  it("cerca per nome, cognome, email e telefono solo nel proprio negozio", async () => {
    expect(await names("")).toEqual(["Mario", "Niccolò", "Sara"]);
    expect(await names("mario")).toEqual(["Mario"]);
    expect(await names("rossi mario")).toEqual(["Mario"]);
    expect(await names("nico_verdi@")).toEqual(["Niccolò"]);
    expect(await names("1234567")).toEqual(["Mario"]);
    expect(await names("niccolo")).toEqual(["Niccolò"]);
    expect(await names("altro")).toEqual([]);
  });

  it("i caratteri speciali valgono come testo", async () => {
    expect(await names("%")).toEqual(["Sara"]);
    expect(await names("_")).toEqual(["Niccolò"]);
    expect(await names("sconti!")).toEqual(["Sara"]);
    expect(await names("' OR 1=1 --")).toEqual([]);
  });

  it("divide l'elenco in pagine senza saltare nessuno", async () => {
    const big = (await makeBusiness()).id;
    await Promise.all(Array.from({ length: 53 }, () => makeCard(big, { updatedAt: new Date(0) })));
    const first = await cardRows(big, "");
    const second = await cardRows(big, "", first.cards.length);
    expect([first.total, first.cards.length, second.cards.length]).toEqual([53, 50, 3]);
    expect(new Set([...first.cards, ...second.cards].map((card) => card.id)).size).toBe(53);
  });
});

it("lo stato di salute segnala una migrazione mancante", async () => {
  expect(await checkHealth()).toEqual({ ok: true, database: "ok", migrations: "ok" });
  await getDb().execute(sql`DELETE FROM schema_migrations WHERE name = '009_operations.sql'`);
  expect(await checkHealth()).toEqual({ ok: false, database: "ok", migrations: "pending" });
  await getDb().execute(sql`INSERT INTO schema_migrations (name) VALUES ('009_operations.sql')`);
});
