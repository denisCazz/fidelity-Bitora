import { describe, expect, it } from "vitest";
import { applyStampAction, runLoyaltyScheduler } from "@/lib/loyalty";
import { getDb } from "@/lib/db";
import { DAY, makeBusiness, makeCard, readCard, readStamps } from "./helpers";
import { defaultDesign } from "@/lib/card-design";

const GOAL = 5;
const options = (extra: { opId?: string; now?: Date } = {}) => ({ goal: GOAL, userId: null, ...extra });
const NOON = new Date("2026-06-15T10:00:00.000Z");

describe("timbri e premi", () => {
  it("aggiunge un timbro e registra la visita", async () => {
    const card = await makeCard((await makeBusiness()).id, { nudgeText: "Torna!" });
    expect(await applyStampAction(card, "stamp", options({ now: NOON }))).toEqual({ ok: true, stamps: 1, rewardsRedeemed: 0, repeated: false });
    expect(await readCard(card)).toMatchObject({ stamps: 1, lastVisitAt: NOON, nudgeText: "" });
  });

  it("la stessa richiesta ripetuta, anche insieme, timbra una volta sola", async () => {
    const card = await makeCard((await makeBusiness()).id);
    const opId = crypto.randomUUID();
    const results = await Promise.all(Array.from({ length: 6 }, () => applyStampAction(card, "stamp", options({ opId }))));
    expect(results.filter((result) => result.ok && !result.repeated)).toHaveLength(1);
    expect(results.every((result) => result.ok && result.stamps === 1)).toBe(true);
    expect(await readStamps(card)).toHaveLength(1);
  });

  it("codici diversi sono timbri diversi, senza perderne nessuno", async () => {
    const card = await makeCard((await makeBusiness()).id);
    await Promise.all(Array.from({ length: 6 }, () => applyStampAction(card, "stamp", options({ opId: crypto.randomUUID() }))));
    expect((await readCard(card)).stamps).toBe(6);
  });

  it("due casse insieme consegnano un solo premio", async () => {
    const card = await makeCard((await makeBusiness()).id, { stamps: GOAL });
    const results = await Promise.all(Array.from({ length: 5 }, () => applyStampAction(card, "redeem", options({ opId: crypto.randomUUID() }))));
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(results.filter((result) => !result.ok && result.reason === "not-enough")).toHaveLength(4);
    expect(await readCard(card)).toMatchObject({ stamps: 0, rewardsRedeemed: 1 });
  });

  it("il premio conserva i timbri in più", async () => {
    const card = await makeCard((await makeBusiness()).id, { stamps: GOAL + 2 });
    expect(await applyStampAction(card, "redeem", options())).toMatchObject({ ok: true, stamps: 2 });
  });

  it("rifiuta senza lasciare tracce", async () => {
    const card = await makeCard((await makeBusiness()).id);
    expect(await applyStampAction(card, "unstamp", options())).toEqual({ ok: false, reason: "no-stamps" });
    expect(await applyStampAction(card, "redeem", options())).toEqual({ ok: false, reason: "not-enough" });
    expect(await applyStampAction("non-esiste", "stamp", options())).toEqual({ ok: false, reason: "missing" });
    expect(await readStamps(card)).toHaveLength(0);
  });
});

describe("visite", () => {
  it("un timbro annullato non conta e torna l'ultima visita precedente", async () => {
    const card = await makeCard((await makeBusiness()).id);
    const before = new Date(NOON.getTime() - 10 * DAY);
    await applyStampAction(card, "stamp", options({ now: before }));
    await applyStampAction(card, "stamp", options({ now: NOON }));
    await applyStampAction(card, "unstamp", options({ now: new Date(NOON.getTime() + 5000) }));
    expect(await readCard(card)).toMatchObject({ stamps: 1, lastVisitAt: before });
    const visits = (await readStamps(card)).filter((row) => row.reason === "visit" && !row.undoneAt);
    expect(visits).toHaveLength(1);
  });

  it("annullare l'unico timbro toglie anche la visita", async () => {
    const card = await makeCard((await makeBusiness()).id);
    await applyStampAction(card, "stamp", options({ now: NOON }));
    await applyStampAction(card, "unstamp", options({ now: NOON }));
    expect(await readCard(card)).toMatchObject({ stamps: 0, lastVisitAt: null });
  });

  it("una correzione dopo giorni non cancella la visita", async () => {
    const card = await makeCard((await makeBusiness()).id);
    await applyStampAction(card, "stamp", options({ now: NOON }));
    await applyStampAction(card, "unstamp", options({ now: new Date(NOON.getTime() + 3 * DAY) }));
    expect(await readCard(card)).toMatchObject({ stamps: 0, lastVisitAt: NOON });
    expect((await readStamps(card)).every((row) => row.undoneAt === null)).toBe(true);
  });

  it("chi ha appena ritirato il premio non riceve l'invito a tornare", async () => {
    const design = { ...defaultDesign("Bar"), goal: GOAL, refillDays: 30, refillMessage: "Ciao {nome}, torna!" };
    const shop = await makeBusiness({ design });
    const old = { lastVisitAt: new Date(NOON.getTime() - 31 * DAY), marketingConsentAt: new Date(0) };
    const redeemed = await makeCard(shop.id, { ...old, stamps: GOAL });
    const absent = await makeCard(shop.id, old);
    await applyStampAction(redeemed, "redeem", options({ now: NOON }));

    expect((await runLoyaltyScheduler(NOON)).nudges).toBe(1);
    expect((await readCard(redeemed)).nudgeText).toBe("");
    expect((await readCard(absent)).nudgeText).toBe("Ciao Anna, torna!");
    // Una volta per visita.
    expect((await runLoyaltyScheduler(NOON)).nudges).toBe(0);
  });
});

it("usa un database di prova", () => {
  expect(process.env.DATABASE_URL).toMatch(/_test$/);
  expect(getDb()).toBeTruthy();
});
