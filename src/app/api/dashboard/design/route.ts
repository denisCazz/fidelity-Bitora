import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { jsonError, requireStaffApi } from "@/lib/api";
import { cardDesignSchema } from "@/lib/card-design";
import { getDb } from "@/lib/db";
import { businesses } from "@/lib/db/schema";
import { emojiDataUrl } from "@/lib/emoji-file";
import { touchBusinessCards } from "@/lib/loyalty";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  design: cardDesignSchema,
});

/** Salva nome e configurazione della tessera. Le tessere già nel Wallet si aggiornano. */
export async function PUT(request: Request) {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const business = ctx.business;
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return jsonError(issue ? `${issue.path.join(".") || "dati"}: ${issue.message}` : "Dati non validi");
  }
  if (parsed.data.design.stampEmoji && !(await emojiDataUrl(parsed.data.design.stampEmoji))) {
    return jsonError("Questa emoji non è disponibile: scegline un'altra.");
  }
  await getDb()
    .update(businesses)
    .set({ name: parsed.data.name, design: parsed.data.design, updatedAt: new Date() })
    .where(eq(businesses.id, business.id));
  if (business.status === "published") {
    touchBusinessCards(business.id).catch((error) => console.error("[wallet] aggiornamento tessere", error));
  }
  return NextResponse.json({ ok: true });
}
