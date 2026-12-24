import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

/**
 * Sessioni in cookie firmati:
 * - USER_COOKIE: chi usa il pannello (titolare o staff). Il negozio su cui lavora
 *   è in ACTIVE_BUSINESS_COOKIE e viene sempre verificato contro business_members;
 * - CUSTOMER_COOKIE: l'account cliente, unico per tutti i negozi.
 */
export const USER_COOKIE = "fb_user";
export const ACTIVE_BUSINESS_COOKIE = "fb_active_business";
export const CUSTOMER_COOKIE = "fb_customer";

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

async function sign(role: string, subject: string, ttl: string, extra: Record<string, string> = {}) {
  return new SignJWT({ role, ...extra })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(subject)
    .setIssuedAt()
    .setExpirationTime(ttl)
    .sign(secret());
}

async function verify(token: string | undefined, role: string) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return payload.role === role && payload.sub ? payload : null;
  } catch {
    return null;
  }
}

// --- Utenti del pannello ------------------------------------------------------

/** Impronta della password attuale: cambiando password, i token che la contengono non valgono più. */
export const passwordFingerprint = (passwordHash: string) => hashSecret(`password:${passwordHash}`).slice(0, 24);

export const createUserToken = (userId: string, passwordHash: string) =>
  sign("user", userId, "30d", { pv: passwordFingerprint(passwordHash) });

/** App Fidelity Cassa: dura di più perché sul telefono è protetto da Face ID. Vale solo per le API che lo accettano. */
export const createAppToken = (userId: string, passwordHash: string) =>
  sign("app", userId, "180d", { pv: passwordFingerprint(passwordHash) });

export const verifyAppToken = (token: string | undefined) => verifyPasswordBound(token, "app");

/** Link «password dimenticata»: vale un'ora e una volta sola (dopo il cambio l'impronta è diversa). */
export const createResetToken = (userId: string, passwordHash: string) =>
  sign("reset", userId, "1h", { pv: passwordFingerprint(passwordHash) });

export type PasswordBoundToken = { userId: string; fingerprint: string };

async function verifyPasswordBound(token: string | undefined, role: string): Promise<PasswordBoundToken | null> {
  const payload = await verify(token, role);
  return payload?.sub && typeof payload.pv === "string" ? { userId: payload.sub, fingerprint: payload.pv } : null;
}

export const verifyResetToken = (token: string) => verifyPasswordBound(token, "reset");

/** Solo firma e scadenza: chi legge dati usa currentUserId() di user-session.ts, che controlla anche la password. */
export const verifyUserToken = (token: string | undefined) => verifyPasswordBound(token, "user");

export async function activeBusinessCookie() {
  return (await cookies()).get(ACTIVE_BUSINESS_COOKIE)?.value ?? null;
}

export const hashPassword = (password: string) => bcrypt.hash(password, 11);
export const checkPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

// --- Clienti -----------------------------------------------------------------

export const createCustomerToken = (customerId: string) => sign("customer", customerId, "365d");

export async function currentCustomerId() {
  return (await verify((await cookies()).get(CUSTOMER_COOKIE)?.value, "customer"))?.sub ?? null;
}

/** Email verificata col codice ma account cliente non ancora creato: vale 30 minuti. */
export const createSignupToken = (email: string) => sign("signup", email, "30m");

export async function verifySignupToken(token: string) {
  return (await verify(token, "signup"))?.sub ?? null;
}

// --- Codici e token ----------------------------------------------------------

export function newLoginCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export function hashSecret(value: string) {
  return createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${value}`).digest("hex");
}

export function newAuthToken() {
  return randomBytes(24).toString("base64url");
}

export function safeEqual(a: string, b: string) {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
