import { NextResponse } from "next/server";
import { isPlatformAdmin, requireAdminApi } from "@/lib/admin";
import { deleteUser } from "@/lib/admin-ops";
import { jsonError } from "@/lib/api";
import { getUser } from "@/lib/business";

/** Cancella un utente dei pannelli. Gli amministratori Bitora non si possono cancellare. */
export async function DELETE(_request: Request, context: RouteContext<"/api/admin/users/[id]">) {
  const { user, denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await context.params;
  const target = await getUser(id);
  if (!target) return jsonError("Utente non trovato", 404);
  if (isPlatformAdmin(target.email)) return jsonError("Un amministratore non si può cancellare da qui.", 403);
  try {
    await deleteUser(id, `cancellazione utente da admin ${user.id.slice(0, 8)}`);
  } catch (error) {
    console.error("[admin] cancellazione utente", error);
    return jsonError("Cancellazione non riuscita: controlla l'abbonamento su Stripe e riprova.", 502);
  }
  return NextResponse.json({ ok: true });
}
