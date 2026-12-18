import { jsonError } from "@/lib/api";
import { currentCustomerId } from "@/lib/auth";
import { exportCustomer } from "@/lib/privacy-ops";

/** Scarica tutti i miei dati (artt. 15 e 20 GDPR). */
export async function GET() {
  const id = await currentCustomerId();
  if (!id) return jsonError("Accedi di nuovo", 401);
  const data = await exportCustomer(id);
  if (!data) return jsonError("Account non trovato", 404);
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="i-miei-dati-fidelity-bitora.json"',
      "Cache-Control": "no-store",
    },
  });
}
