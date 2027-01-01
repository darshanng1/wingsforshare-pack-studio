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
  const email = (req.nextUrl.searchParams.get("email") || "").trim().toLowerCase();
  const filter = email
    ? `wfs_saved_designs?user_email=eq.${encodeURIComponent(email)}&order=updated_at.desc&limit=50`
    : `wfs_saved_designs?order=updated_at.desc&limit=50`;
  const result = await supabaseRest<Array<Record<string, unknown>>>(filter);
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, designs: result.data });
}

export async function POST(req: NextRequest) {
  const body = (await req.json().catch(() => ({}))) as {
    adminSecret?: string;
    userEmail?: string;
    title?: string;
    packFormat?: string;
    widthMm?: number;
    heightMm?: number;
    depthMm?: number;
    labelLang?: string;
    layeredDoc?: unknown;
    previewUrl?: string | null;
  };
  if (!isRequestAdminAuthorized(req, body.adminSecret)) {
    return NextResponse.json({ error: "Unauthorized. Admin session required." }, { status: 401 });
  }
  if (!body.userEmail || !body.title || !body.layeredDoc) {
    return NextResponse.json(
      { error: "userEmail, title, and layeredDoc are required." },
      { status: 400 },
    );
  }
  const result = await supabaseRest<Array<Record<string, unknown>>>("wfs_saved_designs", {
    method: "POST",
    prefer: "return=representation",
    body: {
      user_email: body.userEmail.trim().toLowerCase(),
      title: body.title.trim().slice(0, 120),
      pack_format: (body.packFormat || "stand-up-pouch").slice(0, 60),
      width_mm: Math.round(body.widthMm || 160),
      height_mm: Math.round(body.heightMm || 230),
      depth_mm: Math.round(body.depthMm || 80),
      label_lang: (body.labelLang || "en").slice(0, 10),
      layered_doc: body.layeredDoc,
      preview_url: body.previewUrl || null,
    },
  });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.status });
  }
  return NextResponse.json({ ok: true, design: result.data?.[0] ?? null });
}
