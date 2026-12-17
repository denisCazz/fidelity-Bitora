import QRCode from "qrcode";
import { jsonError, requireStaffApi } from "@/lib/api";
import { publicCardUrl } from "@/lib/business";
import { appUrl } from "@/lib/config";

/** QR della pagina di iscrizione in SVG o PNG, da scaricare (?format=png|svg). */
export async function GET(request: Request) {
  const { ctx, denied } = await requireStaffApi();
  if (denied) return denied;
  const business = ctx.business;
  if (business.status !== "published") return jsonError("Pubblica la tessera per scaricare il QR", 409);
  const url = publicCardUrl(appUrl(), business.slug);
  const format = new URL(request.url).searchParams.get("format") === "png" ? "png" : "svg";
  const filename = `qr-${business.slug}.${format}`;
  const headers = { "Content-Disposition": `attachment; filename="${filename}"`, "Cache-Control": "no-store" };

  if (format === "png") {
    const png = await QRCode.toBuffer(url, { width: 1200, margin: 2, errorCorrectionLevel: "M" });
    return new Response(new Uint8Array(png), { headers: { ...headers, "Content-Type": "image/png" } });
  }
  const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  return new Response(svg, { headers: { ...headers, "Content-Type": "image/svg+xml" } });
}
