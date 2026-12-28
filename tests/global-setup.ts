import { execFileSync } from "node:child_process";
import mysql from "mysql2/promise";

/** Database vuoto a ogni esecuzione, con tutte le migrazioni di sql/. */
export default async function setup() {
  const url = new URL(process.env.TEST_DATABASE_URL ?? "mysql://root@127.0.0.1:3306/fidelity_test");
  const name = url.pathname.slice(1);
  // Il database viene cancellato: mai per sbaglio quello vero.
  if (!/^\w+_test$/.test(name)) throw new Error(`TEST_DATABASE_URL deve finire con _test (ora: ${name})`);
  const admin = new URL(url);
  admin.pathname = "/";
  const connection = await mysql.createConnection({ uri: admin.toString() });
  await connection.query(`DROP DATABASE IF EXISTS \`${name}\``);
  await connection.end();
  execFileSync("node", ["scripts/apply-sql.mjs"], { env: { ...process.env, DATABASE_URL: url.toString() }, stdio: "pipe" });
}
