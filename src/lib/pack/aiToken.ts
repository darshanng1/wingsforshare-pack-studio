import crypto from "crypto";

export interface AiOrderTokenPayload {
  orderRef: string;
  maxRenders: number;
  exp: number; // unix epoch ms
  nonce: string;
}

const usedCounts = new Map<string, number>();

function getSigningSecret(): string | null {
  const secret = process.env.ADMIN_SECRET || process.env.ORDER_TOKEN_SECRET || "";
  return secret.length >= 12 ? secret : null;
}

function base64UrlEncode(buf: Buffer | string): string {
  return Buffer.from(buf)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(str: string): string {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return Buffer.from(padded, "base64").toString("utf8");
}

function sign(data: string, secret: string): string {
  return base64UrlEncode(crypto.createHmac("sha256", secret).update(data).digest());
}

export function isAdminSecretValid(candidate: string | null | undefined): boolean {
  const expected = process.env.ADMIN_SECRET || "";
  if (!expected || !candidate) return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function mintAiOrderToken(params: {
  orderRef: string;
  maxRenders: number;
  ttlHours?: number;
}): { token: string; payload: AiOrderTokenPayload } {
  const secret = getSigningSecret();
  if (!secret) {
    throw new Error("ADMIN_SECRET (min 12 chars) is not configured on the server.");
  }
  const safeMax = Math.max(1, Math.min(12, Math.floor(params.maxRenders)));
  const payload: AiOrderTokenPayload = {
    orderRef: params.orderRef.trim().slice(0, 40) || `WFS-${Date.now().toString().slice(-6)}`,
    maxRenders: safeMax,
    exp: Date.now() + (params.ttlHours ?? 72) * 3600 * 1000,
    nonce: crypto.randomBytes(6).toString("hex"),
  };
  const body = base64UrlEncode(JSON.stringify(payload));
  const sig = sign(body, secret);
  return { token: `${body}.${sig}`, payload };
}

export function verifyAiOrderToken(
  token: string
): { ok: true; payload: AiOrderTokenPayload; remaining: number } | { ok: false; error: string } {
  const secret = getSigningSecret();
  if (!secret) {
    return { ok: false, error: "Server signing secret (ADMIN_SECRET) is not configured." };
  }
  const parts = token.trim().split(".");
  if (parts.length !== 2) {
    return { ok: false, error: "Invalid generation token format." };
  }
  const [body, sig] = parts;
  const expected = sign(body, secret);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: "Invalid or tampered generation token." };
  }
  try {
    const payload = JSON.parse(base64UrlDecode(body)) as AiOrderTokenPayload;
    if (!payload.orderRef || !payload.nonce || typeof payload.exp !== "number") {
      return { ok: false, error: "Malformed generation token." };
    }
    if (Date.now() > payload.exp) {
      return { ok: false, error: "Generation token has expired." };
    }
    const used = usedCounts.get(payload.nonce) ?? 0;
    const remaining = payload.maxRenders - used;
    if (remaining <= 0) {
      return { ok: false, error: "All paid AI photoshoot renders on this token have been used." };
    }
    return { ok: true, payload, remaining };
  } catch {
    return { ok: false, error: "Could not decode generation token." };
  }
}

export function consumeAiTokenCredit(nonce: string): number {
  const next = (usedCounts.get(nonce) ?? 0) + 1;
  usedCounts.set(nonce, next);
  return next;
}
