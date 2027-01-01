import { NextRequest, NextResponse } from "next/server";
import { isRequestAdminAuthorized } from "@/lib/pack/adminSession";
import { isSupabaseConfigured, supabaseRest } from "@/lib/pack/supabaseRest";

export async function GET(req: NextRequest) {
  if (!isRequestAdminAuthorized(req)) {
    return NextResponse.json({ error: "Unauthorized. Admin session required." }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json(
      { error: "Supabase vault is not connected yet.", configured: false },
      { status: 503 },
    );
  }
  const result = await supabaseRest<Array<Record<string, unknown>>>(
    "wfs_orders?order=created_at.desc&limit=100",
  );
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, orders: result.data });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    adminSecret?: string;
    orderRef?: string;
    userEmail?: string;
    customerName?: string;
    tier?: "front99" | "full499" | "combo799" | "agency";
    amountInr?: number;
    utr?: string;
    status?: "pending" | "verified" | "refunded" | "cancelled";
    unlockToken?: string;
  };
  if (!isRequestAdminAuthorized(req, body.adminSecret)) {
    return NextResponse.json({ error: "Unauthorized. Admin session required." }, { status: 401 });
  }
  if (!body.orderRef || !body.userEmail) {
    return NextResponse.json({ error: "orderRef and userEmail are required." }, { status: 400 });
  }
  const result = await supabaseRest<Array<Record<string, unknown>>>("wfs_orders", {
    method: "POST",
    prefer: "resolution=merge-duplicates,return=representation",
    body: {
      order_ref: body.orderRef.trim().slice(0, 60),
      user_email: body.userEmail.trim().toLowerCase(),
      customer_name: (body.customerName || "").trim().slice(0, 120),
      tier: body.tier || "full499",
      amount_inr: Math.round(body.amountInr ?? 499),
      utr: (body.utr || "").trim().slice(0, 40),
      status: body.status || "pending",
      unlock_token: body.unlockToken || null,
      commercial_license_issued_at: body.status === "verified" ? new Date().toISOString() : null,
      updated_at: new Date().toISOString(),
    },
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, order: result.data?.[0] ?? null });
}
