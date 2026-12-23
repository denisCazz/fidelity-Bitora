/**
 * Riporta la piattaforma a zero: restano solo gli utenti in PLATFORM_ADMIN_EMAILS
 * e le impostazioni (platform_settings). Tocca solo le tabelle di Fidelity.
 *
 *   node scripts/reset-platform.mjs             conta e basta, sola lettura
 *   node scripts/reset-platform.mjs --cancella  cancella davvero
 *
 * Si ferma se non trova l'amministratore nel database o se c'è un abbonamento Stripe
 * aperto: quei negozi si eliminano dal pannello admin, che chiude anche l'abbonamento.
 */
import mysql from "mysql2/promise";

const wipe = process.argv.includes("--cancella");
const admins = (process.env.PLATFORM_ADMIN_EMAILS ?? "").split(",").map((item) => item.trim().toLowerCase()).filter(Boolean);
const TABLES = ["users", "businesses", "customers", "loyalty_cards", "loyalty_stamps", "wallet_registrations", "business_invites", "login_codes"];

const db = await mysql.createConnection(process.env.DATABASE_URL);
const rows = async (sql, params = []) => (await db.query(sql, params))[0];
const counts = async () => {
  const out = {};
  for (const table of TABLES) out[table] = Number((await rows(`SELECT COUNT(*) AS n FROM ${table}`))[0].n);
  return out;
};

try {
  const [{ name }] = await rows("SELECT DATABASE() AS name");
  const tables = (await rows("SHOW TABLES")).map((row) => Object.values(row)[0]);
  const kept = admins.length ? Number((await rows("SELECT COUNT(*) AS n FROM users WHERE LOWER(email) IN (?)", [admins]))[0].n) : 0;
  const shops = await rows(
    `SELECT b.name, b.status, b.subscription_status AS abbonamento,
       (b.stripe_subscription_id IS NOT NULL AND b.subscription_status <> 'canceled') AS stripeAperto,
       (SELECT COUNT(*) FROM loyalty_cards c WHERE c.business_id = b.id) AS tessere,
       (SELECT COUNT(*) FROM loyalty_cards c WHERE c.business_id = b.id AND c.google_wallet_at IS NOT NULL) AS google,
       (SELECT COUNT(*) FROM loyalty_stamps s WHERE s.business_id = b.id) AS timbri,
       (SELECT MAX(s.created_at) FROM loyalty_stamps s WHERE s.business_id = b.id) AS ultimoTimbro
     FROM businesses b ORDER BY b.created_at`,
  );
  console.log(JSON.stringify({ database: name, tables, righe: await counts(), adminCheRestano: kept, negozi: shops }));
  if (!wipe) {
    console.log("Solo conteggio: nessuna modifica.");
  } else if (kept === 0) {
    throw new Error("amministratore non trovato nel database: non cancello nulla");
  } else if (shops.some((shop) => Number(shop.stripeAperto))) {
    throw new Error("c'è un abbonamento Stripe aperto: elimina prima quel negozio dal pannello admin");
  } else {
    await db.beginTransaction();
    // Tessere, timbri, dispositivi, inviti e ruoli spariscono a cascata.
    await db.query("DELETE FROM businesses");
    await db.query("DELETE FROM customers");
    await db.query("DELETE FROM login_codes");
    await db.query("DELETE FROM users WHERE LOWER(email) NOT IN (?)", [admins]);
    await db.commit();
    console.log("Fatto. Restano: " + JSON.stringify(await counts()));
  }
} catch (error) {
  await db.rollback().catch(() => {});
  console.error("ERRORE: " + (error instanceof Error ? error.message : error));
  process.exitCode = 1;
} finally {
  await db.end();
}
