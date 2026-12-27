import { NextResponse } from "next/server";
import { isAdminSecretValid, mintAiOrderToken } from "@/lib/pack/aiToken";

export const runtime = "nodejs";

/**
 * Private owner endpoint used after verifying real UPI credit in ICICI Bank
 * (darshanng@okicici). Mints a signed, render-capped generation token so ONLY
 * verified paying customers can trigger paid OpenAI image generation.
 */
export async function POST(req: Request) {
  try {
    const authHeader = req.headers.get("x-admin-secret") || "";
    const body = (await req.json().catch(() => ({}))) as {
      adminSecret?: string;
      orderRef?: string;
      maxRenders?: number;
      ttlHours?: number;
    };

    const providedSecret = authHeader || body.adminSecret || "";
    if (!isAdminSecretValid(providedSecret)) {
      return NextResponse.json(
        { error: "Unauthorized. Valid ADMIN_SECRET is required." },
        { status: 401 }
      );
    }

    const orderRef = (body.orderRef || "").trim();
    if (!orderRef) {
      return NextResponse.json({ error: "orderRef is required." }, { status: 400 });
    }

    const maxRenders = Number(body.maxRenders ?? 3);
    const { token, payload } = mintAiOrderToken({
      orderRef,
      maxRenders: Number.isFinite(maxRenders) ? maxRenders : 3,
      ttlHours: typeof body.ttlHours === "number" ? body.ttlHours : 72,
    });

    return NextResponse.json({
      token,
      orderRef: payload.orderRef,
      maxRenders: payload.maxRenders,
      expiresAt: payload.exp,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not mint token." },
      { status: 500 }
    );
  }
}
