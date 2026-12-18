import { getBusinessById } from "@/lib/business";
import { logoDataUrl } from "@/lib/loyalty";
import { renderIconPng } from "@/lib/wallet/images";

/** Logo quadrato del negozio per Google Wallet (programLogo, 660×660). */
export async function GET(_request: Request, context: RouteContext<"/api/google-wallet/logo/[businessId]">) {
  const { businessId } = await context.params;
  const business = await getBusinessById(businessId);
  if (!business) return new Response(null, { status: 404 });
  const png = await renderIconPng(business.design, 660, await logoDataUrl(business.id));
  return new Response(new Uint8Array(png), {
    headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=86400" },
  });
}
