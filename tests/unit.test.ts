import { describe, expect, it } from "vitest";
import { eachLimit, inOrder } from "@/lib/concurrency";
import { isBirthdayToday } from "@/lib/loyalty";
import { createOpIds } from "@/lib/op-id";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

describe("codici delle operazioni", () => {
  it("chi riprova usa lo stesso codice, una nuova operazione no", () => {
    const ids = createOpIds();
    const first = ids.get("a:stamp", 0);
    expect(ids.get("a:stamp", 60_000)).toBe(first);
    expect(ids.get("a:stamp", 10 * 60_000)).not.toBe(first);
    const second = ids.get("b:stamp", 0);
    expect(ids.get("b:redeem", 0)).not.toBe(second);
    const third = ids.get("b:stamp", 0);
    ids.clear();
    expect(ids.get("b:stamp", 0)).not.toBe(third);
  });
});

describe("lavori in parallelo", () => {
  it("rispetta il limite e li fa tutti", async () => {
    let running = 0;
    let max = 0;
    const done: number[] = [];
    await eachLimit([1, 2, 3, 4, 5, 6, 7], 3, async (n) => {
      max = Math.max(max, ++running);
      await wait(5);
      running -= 1;
      done.push(n);
    });
    expect(max).toBe(3);
    expect(done.sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("stessa chiave in ordine, anche dopo un errore", async () => {
    const log: string[] = [];
    const slow = inOrder("k", async () => {
      await wait(20);
      log.push("lento");
      throw new Error("x");
    });
    const fast = inOrder("k", async () => void log.push("veloce"));
    await expect(slow).rejects.toThrow("x");
    await fast;
    expect(log).toEqual(["lento", "veloce"]);
  });
});

it("compleanni, anche il 29 febbraio", () => {
  const day = (year: string, month: string, date: string) => ({ year, month, day: date });
  expect(isBirthdayToday("1990-06-15", day("2026", "06", "15"))).toBe(true);
  expect(isBirthdayToday("1992-02-29", day("2026", "02", "28"))).toBe(true);
  expect(isBirthdayToday("1992-02-29", day("2028", "02", "28"))).toBe(false);
  expect(isBirthdayToday(null, day("2026", "06", "15"))).toBe(false);
});
