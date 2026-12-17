import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

/**
 * Due tipi di sessione, entrambe in cookie firmati:
 * - azienda (pannello /dashboard): cookie BUSINESS_COOKIE con l'id dell'azienda;
 * - cliente (pagina /c/<slug>/tessera): un cookie per azienda, con l'id della tessera.
 */
export const BUSINESS_COOKIE = "fb_business";
export const customerCookie = (businessId: string) => `fb_card_${businessId.replace(/[^a-zA-Z0-9]/g, "")}`;

const BUSINESS_TTL = "30d";
const CUSTOMER_TTL = "365d";

function secret() {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error("AUTH_SECRET non configurato");
  return new TextEncoder().encode(value);
}

export const cookieOptions = (maxAgeDays: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: maxAgeDays * 24 * 60 * 60,
});

// --- Azienda ---------------------------------------------------------------

export async function createBusinessToken(businessId: string) {
  return new SignJWT({ role: "business" })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(businessId)
    .setIssuedAt()
    .setExpirationTime(BUSINESS_TTL)
    .sign(secret());
}

export async function verifyBusinessToken(token: string) {
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === "business" && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

/** Id dell'azienda collegata, o null. */
export async function currentBusinessId() {
  const token = (await cookies()).get(BUSINESS_COOKIE)?.value;
  return token ? verifyBusinessToken(token) : null;
}

export function hashPassword(password: string) {
  return bcrypt.hash(password, 11);
}

export function checkPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

// --- Cliente ---------------------------------------------------------------

export async function createCustomerToken(cardId: string, businessId: string) {
  return new SignJWT({ role: "customer", biz: businessId })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(cardId)
    .setIssuedAt()
    .setExpirationTime(CUSTOMER_TTL)
    .sign(secret());
}

/** Id della tessera del cliente collegato a questa azienda, o null. */
export async function currentCardId(businessId: string) {
  const token = (await cookies()).get(customerCookie(businessId))?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === "customer" && payload.biz === businessId && payload.sub ? payload.sub : null;
  } catch {
    return null;
  }
}

/** Email verificata col codice ma cliente non ancora iscritto: vale 30 minuti. */
export async function createSignupToken(email: string, businessId: string) {
  return new SignJWT({ role: "signup", biz: businessId, email })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30m")
    .sign(secret());
}

export async function verifySignupToken(token: string, businessId: string) {
  try {
    const { payload } = await jwtVerify(token, secret());
    if (payload.role !== "signup" || payload.biz !== businessId || typeof payload.email !== "string") return null;
    return payload.email;
  } catch {
    return null;
  }
}

// --- Codici e token ----------------------------------------------------------

export function newLoginCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashCode(code: string) {
  const key = process.env.AUTH_SECRET ?? "";
  return createHash("sha256").update(`${key}:${code}`).digest("hex");
}

export function newAuthToken() {
  return randomBytes(24).toString("base64url");
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
