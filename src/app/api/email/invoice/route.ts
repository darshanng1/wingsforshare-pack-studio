import { NextRequest, NextResponse } from "next/server";
import { isRequestAdminAuthorized } from "@/lib/pack/adminSession";
import { sendInvoiceEmail } from "@/lib/pack/email";

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    adminSecret?: string;
    to?: string;
    customerName?: string;
    orderRef?: string;
    tier?: string;
    amountInr?: number;
    utr?: string;
    notes?: string;
  };
  if (!isRequestAdminAuthorized(req, body.adminSecret)) {
    return NextResponse.json({ error: "Unauthorized. Admin session required." }, { status: 401 });
  }
  if (!body.to || !body.orderRef || !body.utr) {
    return NextResponse.json(
      { error: "to, orderRef, and utr are required." },
      { status: 400 },
    );
  }
  const result = await sendInvoiceEmail({
    to: body.to,
    customerName: body.customerName || "Customer",
    orderRef: body.orderRef,
    tier: body.tier || "full499",
    amountInr: Number(body.amountInr ?? 499),
    utr: body.utr,
    notes: body.notes,
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, emailId: result.id });
}
