import { requireStaffApi } from "@/lib/api";
import { listBusinessCards } from "@/lib/loyalty";
import { slugify } from "@/lib/business";

const cell = (value: unknown) => {
  const text = value === null || value === undefined ? "" : value instanceof Date ? value.toISOString() : String(value);
  // Niente formule nei fogli di calcolo (CSV injection).
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Esporta i clienti del negozio in CSV (solo titolari): i dati sono del negozio. */
export async function GET() {
  const { ctx, denied } = await requireStaffApi({ role: "owner" });
  if (denied) return denied;
  const cards = await listBusinessCards(ctx.business.id);
  const header = ["Nome", "Cognome", "Email", "Telefono", "Data di nascita", "Timbri", "Premi ricevuti", "Iscritto il", "Ultima visita", "Consenso novità"];
  const lines = cards.map((card) =>
    [
      card.customer.firstName,
      card.customer.lastName,
      card.customer.email,
      card.customer.phone,
      card.customer.birthday,
      card.stamps,
      card.rewardsRedeemed,
      card.createdAt,
      card.lastVisitAt,
      card.marketingConsentAt ? "sì" : "no",
    ].map(cell).join(";"),
  );
  const csv = "\ufeff" + [header.map(cell).join(";"), ...lines].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="clienti-${slugify(ctx.business.name)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
