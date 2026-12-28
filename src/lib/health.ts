import fs from "node:fs/promises";
import path from "node:path";
import { sql } from "drizzle-orm";
import { getDb } from "@/lib/db";

export type Health = { ok: boolean; database: "ok" | "down"; migrations: "ok" | "pending" | "unknown" };

/** Database raggiungibile e tutte le migrazioni di sql/ applicate. */
export async function checkHealth(): Promise<Health> {
  try {
    const files = (await fs.readdir(path.join(process.cwd(), "sql"))).filter((file) => file.endsWith(".sql"));
    const [rows] = await getDb().execute(sql`SELECT name FROM schema_migrations`);
    const applied = new Set((rows as unknown as { name: string }[]).map((row) => row.name));
    const pending = files.some((file) => !applied.has(file));
    return { ok: !pending, database: "ok", migrations: pending ? "pending" : "ok" };
  } catch (error) {
    console.error("[health]", error);
    return { ok: false, database: "down", migrations: "unknown" };
  }
}
