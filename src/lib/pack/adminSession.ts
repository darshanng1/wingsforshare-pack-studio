import crypto from "crypto";
import type { NextRequest } from "next/server";

export const ADMIN_COOKIE_NAME = "wfs_admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

function getAdminSecret(): string | null {
  const s = process.env.ADMIN_SECRET || "";
  return s.length >= 6 ? s : null;
}

export function isServerAdminConfigured(): boolean {
  return getAdminSecret() !== null;
}

export function checkAdminSecretMatch(candidate?: string | null): boolean {
  const expected = getAdminSecret();
  if (!expected || !candidate) return false;
  const a = Buffer.from(candidate.trim());
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function signPayload(payloadB64: string, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(payloadB64)
    .digest("base64url");
}

export function createAdminSessionCookieValue(): { value: string; maxAgeSeconds: number } {
  const secret = getAdminSecret();
  if (!secret) {
    throw new Error("ADMIN_SECRET is not configured on the server.");
  }
  const exp = Date.now() + SESSION_TTL_MS;
  const payloadB64 = Buffer.from(JSON.stringify({ role: "admin", exp })).toString("base64url");
  const sig = signPayload(payloadB64, secret);
  return {
    value: `${payloadB64}.${sig}`,
    maxAgeSeconds: Math.floor(SESSION_TTL_MS / 1000),
  };
}

export function verifyAdminSessionCookieValue(raw?: string | null): boolean {
  const secret = getAdminSecret();
  if (!secret || !raw) return false;
  const parts = raw.split(".");
  if (parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expected = signPayload(payloadB64, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, "base64url").toString("utf8")) as {
      role?: string;
      exp?: number;
    };
    return parsed.role === "admin" && typeof parsed.exp === "number" && Date.now() < parsed.exp;
  } catch {
    return false;
  }
}

export function isRequestAdminAuthorized(req: NextRequest, bodySecret?: string | null): boolean {
  if (checkAdminSecretMatch(bodySecret || req.headers.get("x-admin-secret"))) {
    return true;
  }
  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionCookieValue(cookieVal);
}
