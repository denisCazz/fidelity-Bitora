/**
 * Cosa risponde Google per le tessere preparate su Google Wallet (sola lettura, niente dati dei clienti).
 * Nel container: `node scripts/google-check.mjs`
 */
import { createSign } from "node:crypto";
import mysql from "mysql2/promise";

const raw = process.env.GOOGLE_WALLET_SERVICE_ACCOUNT.trim();
const account = JSON.parse(raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8"));
const tokenUri = account.token_uri || "https://oauth2.googleapis.com/token";
const now = Math.floor(Date.now() / 1000);
const part = (value) => Buffer.from(JSON.stringify(value)).toString("base64url");
const unsigned = `${part({ alg: "RS256", typ: "JWT" })}.${part({
  scope: "https://www.googleapis.com/auth/wallet_object.issuer",
  iss: account.client_email,
  aud: tokenUri,
  iat: now,
  exp: now + 600,
})}`;
// Solo moduli di Node: jose non è tra i pacchetti dell'immagine Docker.
const signature = createSign("RSA-SHA256").update(unsigned).sign(account.private_key.replace(/\\n/g, "\n"), "base64url");
const assertion = `${unsigned}.${signature}`;
const { access_token: token } = await fetch(tokenUri, {
  method: "POST",
  body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion }),
}).then((res) => res.json());

const connection = await mysql.createConnection(process.env.DATABASE_URL);
const [cards] = await connection.query(
  "SELECT id, google_wallet_at, google_saved_at FROM loyalty_cards WHERE google_wallet_at IS NOT NULL ORDER BY google_wallet_at DESC LIMIT 20",
);
await connection.end();
for (const card of cards) {
  const id = `${process.env.GOOGLE_WALLET_ISSUER_ID.trim()}.card_${card.id.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
  const res = await fetch(`https://walletobjects.googleapis.com/walletobjects/v1/loyaltyObject/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await res.json();
  console.log(
    JSON.stringify({
      card: card.id.slice(0, 4),
      http: res.status,
      error: data.error?.message,
      hasUsers: data.hasUsers,
      hasLinkedDevice: data.hasLinkedDevice,
      state: data.state,
      review: data.classReference?.reviewStatus,
      fields: Object.keys(data),
      saved: card.google_saved_at,
    }),
  );
}
