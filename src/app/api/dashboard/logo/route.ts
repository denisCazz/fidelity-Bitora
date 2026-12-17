import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { jsonError, requireStaffApi } from "@/lib/api";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";
import { touchBusinessCards } from "@/lib/loyalty";

const MAX_BYTES = 1024 * 1024;
const TYPES = new Set(["image/png", "image/jpeg"]);

function looksLike(mime: string, data: Buffer) {
  if (mime === "image/png") return data.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  return data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff;
}

/** Carica il logo (PNG o JPEG, max 1 MB). Salvato nel database. */
export async function POST(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const business = ctx.business;
  const form = await request.formData().catch(() => null);
  const file = form?.get("logo");
  if (!(file instanceof File)) return jsonError("Nessun file ricevuto");
  if (!TYPES.has(file.type)) return jsonError("Usa un'immagine PNG o JPEG");
  if (file.size > MAX_BYTES) return jsonError("Il logo deve pesare meno di 1 MB");
  const data = Buffer.from(await file.arrayBuffer());
  if (!looksLike(file.type, data)) return jsonError("Il file non è un'immagine valida");

  await getDb()
    .update(businesses)
    .set({ logo: data, logoMime: file.type, updatedAt: new Date() })
    .where(eq(businesses.id, business.id));
  if (business.status === "published") touchBusinessCards(business.id).catch(() => {});
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const business = ctx.business;
  await getDb()
    .update(businesses)
    .set({ logo: null, logoMime: null, updatedAt: new Date() })
    .where(eq(businesses.id, business.id));
  if (business.status === "published") touchBusinessCards(business.id).catch(() => {});
  return NextResponse.json({ ok: true });
}
