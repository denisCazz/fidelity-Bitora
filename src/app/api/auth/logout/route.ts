import { NextResponse } from "next/server";
import { BUSINESS_COOKIE } from "@/lib/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.delete(BUSINESS_COOKIE);
  return response;
}
