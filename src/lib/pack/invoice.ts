import { MERCHANT, formatInr, type UpiOrderItem } from "./services";

export interface InvoiceData {
  orderRef: string;
  utr: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  issuedAt: number;
  items: UpiOrderItem[];
  totalInr: number;
}

function esc(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Generates a clean, print-ready HTML invoice for MSME direct UPI payments.
 * Users can print or choose "Save as PDF" straight from the browser.
 */
export function buildInvoiceHtml(data: InvoiceData): string {
  const dateStr = new Date(data.issuedAt).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const logoUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/brand/logo-light.png`
      : `${MERCHANT.website}/brand/logo-light.png`;

  const rows = data.items
    .map((item, idx) => {
      const qty = item.qty ?? 1;
      const lineTotal = item.priceInr * qty;
      return `<tr>
        <td>${idx + 1}</td>
        <td>
          <strong>${esc(item.title)}</strong>
          ${item.subtitle ? `<div class="sub">${esc(item.subtitle)}</div>` : ""}
        </td>
        <td class="r">${qty}</td>
        <td class="r">${esc(formatInr(item.priceInr))}</td>
        <td class="r"><strong>${esc(formatInr(lineTotal))}</strong></td>
      </tr>`;
    })
    .join("");

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${esc(data.orderRef)} — ${esc(MERCHANT.brandName)}</title>
  <style>
    * { box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif; color: #191410; background: #f4efe6; margin: 0; padding: 32px 16px; }
    .sheet { max-width: 780px; margin: 0 auto; background: #ffffff; border: 1px solid #e5ddd0; border-radius: 16px; padding: 36px 40px; }
    .top { display: flex; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 2px solid #191410; padding-bottom: 20px; }
    .logo { height: 42px; width: auto; display: block; }
    .badge { display: inline-block; margin-top: 8px; background: #e8f5ee; color: #166534; font-size: 11px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; padding: 4px 10px; border-radius: 99px; }
    .meta { text-align: right; font-size: 12px; color: #4b433b; line-height: 1.6; }
    .meta h1 { margin: 0 0 6px; font-size: 22px; letter-spacing: .06em; color: #191410; }
    .parties { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin: 24px 0; font-size: 13px; line-height: 1.6; }
    .label { font-size: 10px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: #7a6f63; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: .12em; color: #7a6f63; border-bottom: 1px solid #d9d0c1; padding: 10px 8px; }
    td { border-bottom: 1px solid #efe9de; padding: 12px 8px; vertical-align: top; }
    .r { text-align: right; white-space: nowrap; }
    .sub { font-size: 11px; color: #6c6257; margin-top: 2px; }
    .totals { display: flex; justify-content: flex-end; margin-top: 18px; }
    .total-box { width: 280px; font-size: 13px; }
    .total-row { display: flex; justify-content: space-between; padding: 6px 0; }
    .grand { border-top: 2px solid #191410; margin-top: 6px; padding-top: 10px; font-size: 18px; font-weight: 800; }
    .pay-note { margin-top: 24px; background: #f8f4ed; border: 1px solid #e5ddd0; border-radius: 10px; padding: 14px 16px; font-size: 12px; line-height: 1.6; color: #3d352d; }
    .foot { margin-top: 24px; padding-top: 14px; border-top: 1px solid #efe9de; font-size: 11px; color: #7a6f63; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
    .actions { max-width: 780px; margin: 16px auto 0; text-align: right; }
    .btn { background: #191410; color: #fff; border: 0; padding: 10px 20px; border-radius: 99px; font-size: 13px; font-weight: 600; cursor: pointer; }
    @media print {
      body { background: #fff; padding: 0; }
      .sheet { border: 0; border-radius: 0; padding: 0; }
      .actions { display: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <img src="${esc(logoUrl)}" alt="${esc(MERCHANT.brandName)}" class="logo" />
        <span class="badge">Paid · Direct UPI</span>
      </div>
      <div class="meta">
        <h1>PAYMENT INVOICE</h1>
        <div><strong>Invoice / Order:</strong> ${esc(data.orderRef)}</div>
        <div><strong>Date:</strong> ${esc(dateStr)}</div>
        <div><strong>UPI UTR Ref:</strong> ${esc(data.utr)}</div>
      </div>
    </div>

    <div class="parties">
      <div>
        <div class="label">Billed By (MSME Registered)</div>
        <strong>WingsForShare Digital Solutions</strong><br />
        15, A.K Max Layout, Kuduregere<br />
        Bangalore, Karnataka 562162, India<br />
        Email: info@wingsforshare.com<br />
        Phone: ${esc(MERCHANT.phoneDisplay)}
      </div>
      <div>
        <div class="label">Billed To</div>
        <strong>${esc(data.customerName || "Customer")}</strong><br />
        ${data.customerPhone ? `Mobile: ${esc(data.customerPhone)}<br />` : ""}
        ${data.customerEmail ? `Email: ${esc(data.customerEmail)}<br />` : ""}
        Payment Mode: Direct UPI (${esc(MERCHANT.upiId)})
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width:40px">#</th>
          <th>Service / Deliverable</th>
          <th class="r" style="width:55px">Qty</th>
          <th class="r" style="width:95px">Rate</th>
          <th class="r" style="width:105px">Amount</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>

    <div class="totals">
      <div class="total-box">
        <div class="total-row"><span>Subtotal</span><span>${esc(formatInr(data.totalInr))}</span></div>
        <div class="total-row"><span>Payment Method</span><span>UPI (0% fee)</span></div>
        <div class="total-row grand"><span>Total Paid</span><span>${esc(formatInr(data.totalInr))}</span></div>
      </div>
    </div>

    <div class="pay-note">
      <strong>Payment Receipt Note:</strong> This invoice confirms submission of payment reference
      <strong>${esc(data.utr)}</strong> for order <strong>${esc(data.orderRef)}</strong>.<br />
      <strong>Bank Account:</strong> ${esc(MERCHANT.bank.bankName)} · A/c <strong>${esc(MERCHANT.bank.accountNumber)}</strong> · IFSC <strong>${esc(MERCHANT.bank.ifsc)}</strong> · Branch: ${esc(MERCHANT.bank.branch)} (${esc(MERCHANT.bank.accountName)})<br />
      For any support or invoice queries, email <strong>info@wingsforshare.com</strong> or WhatsApp ${esc(MERCHANT.phoneDisplay)}.
    </div>

    <div class="foot">
      <span>Computer-generated invoice · No signature required</span>
      <span>wingsforshare.com · info@wingsforshare.com</span>
    </div>
  </div>
  <div class="actions">
    <button class="btn" onclick="window.print()">Print / Save as PDF</button>
  </div>
</body>
</html>`;
}

export function openPrintableInvoice(data: InvoiceData): void {
  if (typeof window === "undefined") return;
  const html = buildInvoiceHtml(data);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank", "noopener,noreferrer");
  if (!win) {
    // Fallback download if popup blocked
    const link = document.createElement("a");
    link.href = url;
    link.download = `${data.orderRef}-invoice.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(url), 15000);
}

export function buildInvoiceMailto(data: InvoiceData): string {
  const lines = [
    `Hi WingsForShare,`,
    ``,
    `Payment Invoice — ${data.orderRef}`,
    `Date: ${new Date(data.issuedAt).toLocaleString("en-IN")}`,
    `UPI UTR / Ref: ${data.utr}`,
    `Customer: ${data.customerName || "Customer"}`,
    data.customerPhone ? `Mobile: ${data.customerPhone}` : "",
    data.customerEmail ? `Email: ${data.customerEmail}` : "",
    ``,
    `Items:`,
    ...data.items.map(
      (item, i) =>
        `${i + 1}. ${item.title} — ${formatInr(item.priceInr)}${item.subtitle ? ` (${item.subtitle})` : ""}`,
    ),
    ``,
    `Total Paid: ${formatInr(data.totalInr)} (Direct UPI)`,
  ].filter(Boolean);

  return `mailto:info@wingsforshare.com?subject=${encodeURIComponent(
    `Invoice ${data.orderRef} — ${formatInr(data.totalInr)} Paid`,
  )}&body=${encodeURIComponent(lines.join("\n"))}`;
}
