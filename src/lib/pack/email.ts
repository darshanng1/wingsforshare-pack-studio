import { SITE_CONFIG } from "@/lib/pack/siteConfig";

export function isResendConfigured(): boolean {
  return Boolean((process.env.RESEND_API_KEY || "").trim());
}

export interface InvoiceEmailParams {
  to: string;
  customerName: string;
  orderRef: string;
  tier: string;
  amountInr: number;
  utr: string;
  notes?: string;
}

export async function sendInvoiceEmail(
  params: InvoiceEmailParams,
): Promise<{ ok: true; id: string } | { ok: false; status: number; error: string }> {
  const apiKey = (process.env.RESEND_API_KEY || "").trim();
  if (!apiKey) {
    return {
      ok: false,
      status: 503,
      error: "Email service is not connected yet. Set RESEND_API_KEY in Vercel.",
    };
  }

  const fromAddr =
    (process.env.RESEND_FROM_EMAIL || "").trim() ||
    `${SITE_CONFIG.brandName} <${SITE_CONFIG.email}>`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#171412;background:#f7f4ef;border-radius:16px;">
      <p style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#d94b1e;font-weight:700;margin:0;">Payment Receipt</p>
      <h1 style="font-size:22px;margin:6px 0 16px;">${SITE_CONFIG.legalName}</h1>
      <table style="width:100%;border-collapse:collapse;background:#ffffff;border-radius:12px;overflow:hidden;font-size:13px;">
        <tr><td style="padding:10px 14px;border-bottom:1px solid #eee;color:#666;">Order Ref</td><td style="padding:10px 14px;border-bottom:1px solid #eee;font-weight:700;">${escapeHtml(params.orderRef)}</td></tr>
        <tr><td style="padding:10px 14px;border-bottom:1px solid #eee;color:#666;">Customer</td><td style="padding:10px 14px;border-bottom:1px solid #eee;">${escapeHtml(params.customerName || "Customer")}</td></tr>
        <tr><td style="padding:10px 14px;border-bottom:1px solid #eee;color:#666;">Plan</td><td style="padding:10px 14px;border-bottom:1px solid #eee;">${escapeHtml(params.tier)}</td></tr>
        <tr><td style="padding:10px 14px;border-bottom:1px solid #eee;color:#666;">Amount Paid</td><td style="padding:10px 14px;border-bottom:1px solid #eee;font-weight:700;">₹${Math.round(params.amountInr)} INR</td></tr>
        <tr><td style="padding:10px 14px;color:#666;">UPI / Bank UTR</td><td style="padding:10px 14px;font-family:monospace;">${escapeHtml(params.utr)}</td></tr>
      </table>
      ${params.notes ? `<p style="font-size:12px;color:#444;margin-top:14px;white-space:pre-line;">${escapeHtml(params.notes)}</p>` : ""}
      <p style="font-size:11px;color:#666;margin-top:18px;line-height:1.5;">
        Support &amp; Billing: <a href="mailto:${SITE_CONFIG.email}">${SITE_CONFIG.email}</a> · ${SITE_CONFIG.phoneDisplay}<br/>
        ${SITE_CONFIG.address.street}, ${SITE_CONFIG.address.city}, ${SITE_CONFIG.address.state} ${SITE_CONFIG.address.postalCode}
      </p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromAddr,
        to: [params.to.trim()],
        reply_to: SITE_CONFIG.email,
        subject: `Invoice & Receipt — ${params.orderRef} (${SITE_CONFIG.brandName})`,
        html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { ok: false, status: res.status, error: errText || `Resend HTTP ${res.status}` };
    }
    const json = (await res.json()) as { id?: string };
    return { ok: true, id: json.id || "sent" };
  } catch (err) {
    return {
      ok: false,
      status: 502,
      error: err instanceof Error ? err.message : "Failed to send email.",
    };
  }
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
