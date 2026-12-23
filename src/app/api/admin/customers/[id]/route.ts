import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { requireAdminApi } from "@/lib/admin";
import { jsonError } from "@/lib/api";
import { getDb } from "@/lib/db";
import { customers } from "@/lib/db/schema";
import { deleteCustomer } from "@/lib/privacy-ops";

/** Cancella un account cliente con tutte le sue tessere. */
export async function DELETE(_request: Request, context: RouteContext<"/api/admin/customers/[id]">) {
  const { denied } = await requireAdminApi();
  if (denied) return denied;
  const { id } = await context.params;
  const [customer] = await getDb().select({ id: customers.id }).from(customers).where(eq(customers.id, id));
  if (!customer) return jsonError("Cliente non trovato", 404);
  await deleteCustomer(id);
  return NextResponse.json({ ok: true });
}
