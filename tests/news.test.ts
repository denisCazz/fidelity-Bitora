import { generateKeyPairSync } from "node:crypto";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { makeBusiness, makeCard, readCard } from "./helpers";

/** Google finto: registra i messaggi e può fallire a comando. */
const messages: string[] = [];
let failing = new Set<string>();
const server = http.createServer((req, res) => {
  const url = req.url ?? "";
  req.resume().on("end", () => {
    const id = /fc_([\w-]+)|loyaltyObject\/[^/]*?([0-9a-f-]{36})/.exec(decodeURIComponent(url))?.slice(1).find(Boolean) ?? "";
    let status = 200;
    if (url.endsWith("/addMessage")) {
      if (failing.has(id)) status = 500;
      else messages.push(id);
    }
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(url === "/token" ? { access_token: "t", expires_in: 3600 } : {}));
  });
});

let loyalty: typeof import("@/lib/loyalty");

beforeAll(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048, privateKeyEncoding: { type: "pkcs8", format: "pem" }, publicKeyEncoding: { type: "spki", format: "pem" } });
  vi.stubEnv("GOOGLE_WALLET_API_URL", base);
  vi.stubEnv("GOOGLE_WALLET_ISSUER_ID", "1");
  vi.stubEnv("GOOGLE_WALLET_SERVICE_ACCOUNT", JSON.stringify({ client_email: "a@b.c", private_key: privateKey, token_uri: `${base}/token` }));
  vi.resetModules();
  loyalty = await import("@/lib/loyalty");
});
afterAll(() => void server.close());
beforeEach(() => {
  messages.length = 0;
  failing = new Set();
});

const EARLIER = new Date("2026-01-01T00:00:00.000Z");
const android = { googleWalletAt: EARLIER, marketingConsentAt: EARLIER };

it("consegna una volta sola, solo a chi ha dato il consenso", async () => {
  const shop = await makeBusiness();
  const cards = await Promise.all(Array.from({ length: 12 }, () => makeCard(shop.id, android)));
  await makeCard(shop.id, { googleWalletAt: EARLIER });
  expect(await loyalty.saveNews(shop.id, "Timbro doppio!")).toEqual({ recipients: 12, repeated: false });
  // Consegna e ripresa automatica nello stesso momento.
  await Promise.all([loyalty.deliverNews(shop.id), loyalty.resumeNews()]);
  await loyalty.resumeNews();
  expect([...messages].sort()).toEqual([...cards].sort());
});

it("riprende chi non l'ha ricevuto per un errore", async () => {
  const shop = await makeBusiness();
  const [ok, broken] = [await makeCard(shop.id, android), await makeCard(shop.id, android)];
  failing.add(broken);
  await loyalty.saveNews(shop.id, "Ciao");
  await loyalty.deliverNews(shop.id);
  expect(messages).toEqual([ok]);
  expect((await readCard(broken)).newsSentAt).toBeNull();
  failing.clear();
  await loyalty.resumeNews();
  expect(messages).toEqual([ok, broken]);
});

it("il secondo tentativo dello stesso messaggio non riparte, uno nuovo sì", async () => {
  const shop = await makeBusiness();
  expect((await loyalty.saveNews(shop.id, "Uno")).repeated).toBe(false);
  expect((await loyalty.saveNews(shop.id, "Uno")).repeated).toBe(true);
  expect((await loyalty.saveNews(shop.id, "Due")).repeated).toBe(false);
});

it("chi si iscrive dopo non riceve il messaggio vecchio", async () => {
  const shop = await makeBusiness();
  await loyalty.saveNews(shop.id, "Ciao", new Date(Date.now() - 60_000));
  await makeCard(shop.id, { googleWalletAt: new Date(), marketingConsentAt: new Date() });
  await loyalty.resumeNews();
  expect(messages).toEqual([]);
});
