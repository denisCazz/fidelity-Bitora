import { NextResponse } from "next/server";
import { customerCookie } from "@/lib/auth";
import { getBusinessBySlug } from "@/lib/business";

export async function POST(_request: Request, context: RouteContext<"/api/c/[slug]/logout">) {
  const { slug } = await context.params;
  const business = await getBusinessBySlug(slug);
  const response = NextResponse.json({ ok: true });
  if (business) response.cookies.delete(customerCookie(business.id));
  return response;
}
