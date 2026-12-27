import crypto from "crypto";

export type SignedTier = "front99" | "full499" | "combo799" | "agency";

export interface SignedUnlockPayload {
  orderRef: string;
  utr: string;
  tier: SignedTier;
  amountInr: number;
  customerEmail: string;
  exp: number; // unix epoch ms
  nonce: string;
}

function getSecret(): string | null {
  const s = process.env.ADMIN_SECRET || process.env.ORDER_TOKEN_SECRET || "";
  return s.length >= 12 ? s : null;
}

function b64u(input: Buffer | string): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function unb64u(str: string): string {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

function hmac(body: string, secret: string): string {
  return b64u(crypto.createHmac("sha256", secret).update(body).digest());
}

/** Hash passwords with scrypt + random 16-byte salt (ready for Supabase/Postgres auth). */
export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const key = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${key}`;
}

export function verifyPasswordScrypt(password: string, stored: string): boolean {
  const [salt, keyHex] = stored.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(keyHex, "hex");
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

/** Issue a tamper-proof server-signed purchase unlock token (HMAC-SHA256). */
export function mintUnlockToken(params: {
  orderRef: string;
  utr: string;
  tier: SignedTier;
  amountInr: number;
  customerEmail?: string;
  ttlDays?: number;
}): { token: string; payload: SignedUnlockPayload } {
  const secret = getSecret();
  if (!secret) {
    throw new Error("ADMIN_SECRET (min 12 chars) is not configured on the server.");
  }
  const ttlDays = params.ttlDays ?? (params.tier === "agency" ? 31 : 365);
  const payload: SignedUnlockPayload = {
    orderRef: params.orderRef.trim().slice(0, 40),
    utr: params.utr.trim().slice(0, 32),
    tier: params.tier,
    amountInr: Math.max(0, Math.round(params.amountInr)),
    customerEmail: (params.customerEmail || "").trim().slice(0, 120),
    exp: Date.now() + ttlDays * 24 * 3600 * 1000,
    nonce: crypto.randomBytes(6).toString("hex"),
  };
  const body = b64u(JSON.stringify(payload));
  const sig = hmac(body, secret);
  return { token: `${body}.${sig}`, payload };
}

export function verifyUnlockToken(
  token: string,
): { ok: true; payload: SignedUnlockPayload } | { ok: false; error: string } {
  const secret = getSecret();
  if (!secret) {
    return { ok: false, error: "Server signing secret (ADMIN_SECRET) is not configured." };
  }
  const parts = token.trim().split(".");
  if (parts.length !== 2) return { ok: false, error: "Invalid unlock token format." };
  const [body, sig] = parts;
  const expected = hmac(body, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: "Unlock token signature invalid or tampered." };
  }
  try {
    const payload = JSON.parse(unb64u(body)) as SignedUnlockPayload;
    if (!payload.orderRef || !payload.tier || typeof payload.exp !== "number") {
      return { ok: false, error: "Malformed unlock token." };
    }
    if (Date.now() > payload.exp) {
      return { ok: false, error: "Unlock token expired." };
    }
    return { ok: true, payload };
  } catch {
    return { ok: false, error: "Could not decode unlock token." };
  }
}
