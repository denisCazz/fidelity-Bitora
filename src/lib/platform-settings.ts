import { eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { platformSettings } from "@/lib/db/schema";

export async function getSetting(name: string) {
  const [row] = await getDb().select().from(platformSettings).where(eq(platformSettings.name, name));
  return row?.value ?? null;
}

export async function setSetting(name: string, value: string) {
  await getDb()
    .insert(platformSettings)
    .values({ name, value })
    .onDuplicateKeyUpdate({ set: { value, updatedAt: new Date() } });
}
