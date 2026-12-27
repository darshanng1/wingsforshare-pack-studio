import { NextRequest, NextResponse } from "next/server";
import { isAdminSecretValid, mintAiOrderToken } from "@/lib/pack/aiToken";
import { mintUnlockToken, type SignedTier } from "@/lib/pack/serverAuth";

const VALID_TIERS: SignedTier[] = ["front99", "full499", "combo799", "agency"];

/**
 * Admin-protected endpoint: after confirming a real UPI/ICICI UTR in your bank app,
 * call POST /api/orders/verify to mint:
 *   1) A tamper-proof HMAC-signed unlockToken (verifiable via /api/orders/status)
 *   2) A capped custom studio render token (aiToken) for /api/ai-mockup
 *   3) A ready-to-send receipt message for WhatsApp/email
 */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      adminSecret?: string;
      orderRef?: string;
      utr?: string;
      tier?: string;
      amountInr?: number;
      customerName?: string;
      customerEmail?: string;
    };

    if (!isAdminSecretValid(body.adminSecret || req.headers.get("x-admin-secret"))) {
      return NextResponse.json({ error: "Unauthorized. Valid ADMIN_SECRET required." }, { status: 401 });
    }

    const orderRef = (body.orderRef || `WFS-${Date.now().toString().slice(-6)}`).trim();
    const utr = (body.utr || "").trim();
    if (utr.length < 6) {
      return NextResponse.json({ error: "Valid bank UTR reference is required." }, { status: 400 });
    }

    const tier: SignedTier = VALID_TIERS.includes(body.tier as SignedTier)
      ? (body.tier as SignedTier)
      : "full499";
    const defaultAmount =
      tier === "front99" ? 99 : tier === "full499" ? 499 : tier === "combo799" ? 799 : 2499;
    const amountInr = Number.isFinite(body.amountInr) ? Number(body.amountInr) : defaultAmount;

    const unlock = mintUnlockToken({
      orderRef,
      utr,
      tier,
      amountInr,
      customerEmail: body.customerEmail,
    });

    const maxRenders = tier === "combo799" ? 3 : tier === "agency" ? 12 : 1;
    const render = mintAiOrderToken({ orderRef, maxRenders, ttlHours: 168 });

    const receiptText = [
      `WingsForShare Pack Studio — Payment Confirmed`,
      `Order Ref: ${orderRef}`,
      `Customer: ${body.customerName || "Customer"}`,
      `Plan: ${tier} (₹${amountInr})`,
      `UPI/Bank UTR: ${utr}`,
      `Custom Studio Token (${maxRenders} render${maxRenders > 1 ? "s" : ""}): ${render.token}`,
      `Verified Unlock Token: ${unlock.token}`,
      `Support: info@wingsforshare.com | +91 86187 64541`,
    ].join("\n");

    return NextResponse.json({
      ok: true,
      orderRef,
      tier,
      amountInr,
      unlockToken: unlock.token,
      renderToken: render.token,
      maxRenders,
      expiresAt: unlock.payload.exp,
      receiptText,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not verify order." },
      { status: 500 },
    );
  }
}
