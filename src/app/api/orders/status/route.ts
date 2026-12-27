import { NextRequest, NextResponse } from "next/server";
import { verifyUnlockToken } from "@/lib/pack/serverAuth";

/** Server-side verification endpoint for signed purchase unlock tokens. */
export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { unlockToken?: string };
    const token = (body.unlockToken || "").trim();
    if (!token) {
      return NextResponse.json({ ok: false, error: "unlockToken is required." }, { status: 400 });
    }
    const result = verifyUnlockToken(token);
    if (!result.ok) {
      return NextResponse.json({ ok: false, error: result.error }, { status: 401 });
    }
    return NextResponse.json({
      ok: true,
      orderRef: result.payload.orderRef,
      tier: result.payload.tier,
      amountInr: result.payload.amountInr,
      expiresAt: result.payload.exp,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Malformed request." }, { status: 400 });
  }
}
