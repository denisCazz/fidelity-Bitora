import { getBusinessLogo } from "@/lib/business";

/** Logo pubblico dell'azienda (pagina di iscrizione, anteprima tessera, poster QR). */
export async function GET(_request: Request, context: RouteContext<"/api/logo/[id]">) {
  const { id } = await context.params;
  const logo = await getBusinessLogo(id);
  if (!logo) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(logo.data), {
    headers: {
      "Content-Type": logo.mime,
      "Cache-Control": "public, max-age=300",
      "Last-Modified": logo.updatedAt.toUTCString(),
    },
  });
}
