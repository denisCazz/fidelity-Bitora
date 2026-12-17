import { NextResponse } from "next/server";
import { ACTIVE_BUSINESS_COOKIE, USER_COOKIE } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(USER_COOKIE);
  response.cookies.delete(ACTIVE_BUSINESS_COOKIE);
  return response;
}
