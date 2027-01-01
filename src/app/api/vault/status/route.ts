import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  isServerAdminConfigured,
  verifyAdminSessionCookieValue,
} from "@/lib/pack/adminSession";
import { isResendConfigured } from "@/lib/pack/email";
import { isSupabaseConfigured } from "@/lib/pack/supabaseRest";

/** Public health/readiness check (returns booleans only — never exposes secret values). */
export async function GET(req: NextRequest) {
  const cookieVal = req.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return NextResponse.json({
    serverAdminSecretReady: isServerAdminConfigured(),
    serverAdminAuthenticated: verifyAdminSessionCookieValue(cookieVal),
    supabaseVaultReady: isSupabaseConfigured(),
    resendEmailReady: isResendConfigured(),
    razorpayReady: Boolean(
      (process.env.RAZORPAY_KEY_ID || "").trim() &&
        (process.env.RAZORPAY_KEY_SECRET || "").trim(),
    ),
  });
}
