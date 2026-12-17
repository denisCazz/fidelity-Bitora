import { redirect } from "next/navigation";
import { resolveStaffContext, type StaffContext } from "@/lib/business";

/** Contesto del pannello per le pagine: senza accesso → login; senza negozi → crea il primo. */
export async function requireStaff(options: { owner?: boolean } = {}): Promise<StaffContext> {
  const result = await resolveStaffContext();
  if (result.status === "anonymous") redirect("/accedi");
  if (result.status !== "ok") redirect("/dashboard/nuovo");
  if (options.owner && result.context.role !== "owner") redirect("/dashboard/clienti");
  return result.context;
}
