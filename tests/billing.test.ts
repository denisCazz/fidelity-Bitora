import { beforeEach, describe, expect, it, vi } from "vitest";
import { billingState } from "@/lib/billing";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";
import type { sendOwnerNoticeEmail } from "@/lib/email";
import { sendOwnerNotices } from "@/lib/notices";
import { DAY, makeBusiness, makeCard, makeOwner } from "./helpers";

const NOON = new Date("2026-06-15T10:00:00.000Z");
const inDays = (days: number) => new Date(NOON.getTime() + days * DAY);

describe("stato dell'abbonamento", () => {
  const base = { trialEndsAt: null, currentPeriodEnd: null, stripeSubscriptionId: null };
  it.each([
    ["prova in corso", { ...base, subscriptionStatus: "trialing" as const, trialEndsAt: inDays(5) }, true],
    ["prova finita", { ...base, subscriptionStatus: "trialing" as const, trialEndsAt: inDays(-1) }, false],
    ["pagato", { ...base, subscriptionStatus: "active" as const }, true],
    ["gratuito", { ...base, subscriptionStatus: "free" as const }, true],
    ["pagamento fallito da poco", { ...base, subscriptionStatus: "past_due" as const, currentPeriodEnd: inDays(-2) }, true],
    ["pagamento fallito da troppo", { ...base, subscriptionStatus: "past_due" as const, currentPeriodEnd: inDays(-8) }, false],
    ["disdetto, periodo ancora pagato", { ...base, subscriptionStatus: "canceled" as const, currentPeriodEnd: inDays(3) }, true],
    ["disdetto e scaduto", { ...base, subscriptionStatus: "canceled" as const, currentPeriodEnd: inDays(-1) }, false],
  ])("%s", (_name, business, active) => {
    expect(billingState(business, NOON).active).toBe(active);
  });
});

describe("avvisi ai titolari", () => {
  const send = vi.fn<typeof sendOwnerNoticeEmail>();
  const trial = (days: number) => ({ subscriptionStatus: "trialing" as const, trialEndsAt: inDays(days) });

  beforeEach(async () => {
    vi.stubEnv("RESEND_API_KEY", "finta");
    send.mockReset().mockResolvedValue({ sent: true });
    await getDb().delete(businesses);
  });

  it.each([
    [5, null],
    [2, "finisce il"],
    [-1, "la prova è finita"],
    [-5, null],
    [-8, "ancora sospesa"],
    [-60, null],
    [-340, "saranno cancellati"],
  ])("fine prova a %i giorni → %s", async (days, subject) => {
    const shop = await makeBusiness(trial(days));
    const owner = await makeOwner(shop.id);
    await makeCard(shop.id);
    await sendOwnerNotices(NOON, send);
    await sendOwnerNotices(NOON, send);
    expect(send).toHaveBeenCalledTimes(subject ? 1 : 0);
    if (!subject) return;
    const mail = send.mock.calls[0][0];
    expect(mail.to).toBe(owner.email);
    expect(mail.subject).toContain(subject);
    expect(mail.paragraphs.join(" ")).toContain("1 cliente ha la tua tessera");
  });

  it("non scrive a chi è già abbonato, gratuito o ha la carta registrata", async () => {
    for (const values of [
      { subscriptionStatus: "active" as const, trialEndsAt: inDays(-1) },
      { subscriptionStatus: "free" as const, trialEndsAt: inDays(-1) },
      { ...trial(2), stripeSubscriptionId: "sub_1" },
    ]) {
      await makeOwner((await makeBusiness(values)).id);
    }
    expect(await sendOwnerNotices(NOON, send)).toBe(0);
  });

  it("riprova se l'invio fallisce, e riavvisa se la prova viene prolungata", async () => {
    const shop = await makeBusiness(trial(2));
    await makeOwner(shop.id);
    send.mockResolvedValueOnce({ sent: false });
    expect(await sendOwnerNotices(NOON, send)).toBe(0);
    expect(await sendOwnerNotices(NOON, send)).toBe(1);
    await getDb().update(businesses).set({ trialEndsAt: inDays(12) });
    expect(await sendOwnerNotices(inDays(10), send)).toBe(1);
  });

  it("di notte non scrive", async () => {
    await makeOwner((await makeBusiness(trial(2))).id);
    expect(await sendOwnerNotices(new Date("2026-06-15T01:00:00.000Z"), send)).toBe(0);
  });

  it("avvisa anche chi ha disdetto prima di cancellare i dati", async () => {
    await makeOwner((await makeBusiness({ subscriptionStatus: "canceled", trialEndsAt: inDays(-500), currentPeriodEnd: inDays(-340) })).id);
    expect(await sendOwnerNotices(NOON, send)).toBe(1);
  });
});
