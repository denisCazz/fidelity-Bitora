import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { USER_COOKIE, verifyUserToken } from "@/lib/auth";

/** Il pannello dei negozi richiede l'accesso. */
export async function proxy(request: NextRequest) {
  const token = request.cookies.get(USER_COOKIE)?.value;
  if (!token || !(await verifyUserToken(token))) {
    const login = new URL("/accedi", request.url);
    login.searchParams.set("from", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/admin"],
};
