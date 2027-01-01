import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  checkAdminSecretMatch,
  createAdminSessionCookieValue,
  isServerAdminConfigured,
  verifyAdminSessionCookieValue,
} from "@/lib/pack/adminSession";

export async function GET(req: NextRequest) {
  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return NextResponse.json({
    configured: isServerAdminConfigured(),
    authenticated: verifyAdminSessionCookieValue(cookieVal),
  });
}

export async function POST(req: NextRequest) {
  if (!isServerAdminConfigured()) {
    return NextResponse.json(
      { error: "ADMIN_SECRET is not configured on the server." },
      { status: 503 },
    );
  }
  const body = (await req.json().catch(() => ({}))) as { secret?: string };
  if (!checkAdminSecretMatch(body.secret)) {
    return NextResponse.json({ error: "Invalid ADMIN_SECRET." }, { status: 401 });
  }

  const { value, maxAgeSeconds } = createAdminSessionCookieValue();
  const res = NextResponse.json({ ok: true, authenticated: true });
  res.cookies.set(ADMIN_COOKIE_NAME, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: maxAgeSeconds,
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true, authenticated: false });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return res;
}
