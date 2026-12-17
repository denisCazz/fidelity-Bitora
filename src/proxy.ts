import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { BUSINESS_COOKIE, verifyBusinessToken } from "@/lib/auth";

/** Il pannello delle aziende richiede l'accesso. */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(BUSINESS_COOKIE)?.value;
  if (!token || !(await verifyBusinessToken(token))) {
    const login = new URL("/accedi", request.url);
    login.searchParams.set("from", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*"],
};
