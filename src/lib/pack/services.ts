export const MERCHANT = {
  brandName: "WingsForShare",
  payeeName: "Darshan N.G",
  upiId: process.env.NEXT_PUBLIC_UPI_ID || "darshanng@okicici",
  bank: {
    bankName: "ICICI BANK LTD",
    accountName: "Darshan N.G",
    accountNumber: "369801502798",
    ifsc: "ICIC0003698",
    branch: "Battarhalli",
  },
  phoneDisplay: "+91 86187 64541",
  phoneTel: "+918618764541",
  whatsappNumber: "918618764541",
  email: "info@wingsforshare.com",
  website: "https://www.wingsforshare.com",
  servicePath: "/services/3d-packaging-design",
  serviceUrl: "https://www.wingsforshare.com/services/3d-packaging-design",
} as const;

export interface ServicePackage {
  id: string;
  name: string;
  priceInr: number;
  turnaround: string;
  summary: string;
  deliverables: string[];
  featured?: boolean;
}

export const SERVICES: ServicePackage[] = [
  {
    id: "single-render",
    name: "Single 3D Render",
    priceInr: 99,
    turnaround: "Same day",
    summary: "One clean high-resolution studio pack shot with your label artwork.",
    deliverables: [
      "1× 4K studio PNG, no watermark",
      "Front, back or 3/4 angle",
      "Matte, gloss, kraft or foil finish",
      "One minor colour or angle tweak",
    ],
  },
  {
    id: "ecommerce-pack",
    name: "E-Commerce Listing Pack",
    priceInr: 499,
    turnaround: "24 hours",
    summary: "Marketplace-ready renders built for Amazon, Flipkart and Shopify listings.",
    deliverables: [
      "4× HD angles: front, back, 3/4 and top",
      "Pure white and soft studio backdrops",
      "1× 9:16 WhatsApp and Reel promo card",
      "2 revision rounds included",
    ],
  },
  {
    id: "full-design",
    name: "Full Packaging + Dieline",
    priceInr: 1999,
    turnaround: "2–3 days",
    featured: true,
    summary: "Print-ready front and back layout plus realistic 3D approval mockups.",
    deliverables: [
      "Original front and back artwork design",
      "1:1 mm print-ready SVG and PDF dieline",
      "4-angle proof sheet and HD renders",
      "3 revision rounds and press handoff",
    ],
  },
  {
    id: "custom-shape",
    name: "Custom 3D Shape Setup",
    priceInr: 3500,
    turnaround: "3–5 days",
    summary: "A bespoke bottle, jar, tin or die-cut box modelled to your specs.",
    deliverables: [
      "Custom parametric 3D model build",
      "4 second spinning 3D showcase video",
      "Full four-angle studio render kit",
      "Dedicated shape link for re-orders",
    ],
  },
];

export const PACK_FORMAT_NAMES = [
  "Stand-up pouch",
  "Folding carton",
  "Dropper bottle",
  "Beverage can",
  "Glass jar",
  "Cosmetic tube",
  "Chocolate bar",
  "Gift box",
  "Malt tin",
  "Pillow sachet",
  "Pump bottle",
  "Protein tub",
  "Hex box",
  "Mailer box",
  "Carry bag",
];

export const SERVICE_FAQ = [
  {
    q: "How do I pay for a package?",
    a: "Tap “Pay via UPI” on any package, scan the QR or open your UPI app (GPay, PhonePe, Paytm, BHIM), then paste the UTR and confirm the order on WhatsApp. No card or account is needed.",
  },
  {
    q: "What do I receive at the end?",
    a: "Studio PNG renders in 4K, a proof sheet with four angles, and for design scopes a 1:1 mm print-ready SVG and PDF dieline the printer can open directly.",
  },
  {
    q: "I do not have design files. Can you still start?",
    a: "Yes. Share your brand name, logo if you have one, and product copy on WhatsApp or email. We build the label layout and dieline from scratch for the Full Packaging scope.",
  },
  {
    q: "Can you model a bottle or box shape that is not in the studio?",
    a: "Yes. The Custom 3D Shape Setup covers a bespoke parametric model, a spinning showcase video and a four-angle render kit for your exact dimensions.",
  },
  {
    q: "How fast is delivery?",
    a: "Single renders are same day, e-commerce listing packs within 24 hours, full packaging and dielines in 2–3 days, and custom shapes in 3–5 days depending on feedback speed.",
  },
];

export function formatInr(amountInr: number): string {
  return `₹${Math.round(amountInr).toLocaleString("en-IN")}`;
}

export function makeOrderRef(): string {
  const digits = String(Date.now()).slice(-6);
  return `WFS-${digits}`;
}

export function buildUpiUri(params: {
  amountInr: number;
  orderRef: string;
  upiId?: string;
  payeeName?: string;
}): string {
  const pa = (params.upiId || MERCHANT.upiId).trim();
  const pn = (params.payeeName || MERCHANT.payeeName).trim();
  const am = Math.max(1, Math.round(params.amountInr)).toFixed(2);
  const tn = `${params.orderRef} Packaging Service`;
  const query = new URLSearchParams({ pa, pn, am, cu: "INR", tn });
  return `upi://pay?${query.toString()}`;
}

export interface UpiOrderItem {
  id: string;
  title: string;
  subtitle?: string;
  priceInr: number;
  qty?: number;
}

export function buildWhatsAppOrderUrl(params: {
  items: UpiOrderItem[];
  totalInr: number;
  orderRef: string;
  customerName: string;
  customerPhone: string;
  utrNumber: string;
  note: string;
}): string {
  const lines = [
    `Hi ${MERCHANT.brandName},`,
    `New 3D Packaging Order — ${params.orderRef}`,
    "",
    "Items:",
    ...params.items.map((item, idx) => {
      const qty = item.qty ?? 1;
      const lineTotal = formatInr(item.priceInr * qty);
      const spec = item.subtitle ? ` [${item.subtitle}]` : "";
      return `${idx + 1}. ${item.title} × ${qty} = ${lineTotal}${spec}`;
    }),
    "",
    `Total Amount: ${formatInr(params.totalInr)}`,
    params.customerName.trim() ? `Name: ${params.customerName.trim()}` : "",
    params.customerPhone.trim() ? `Phone: ${params.customerPhone.trim()}` : "",
    params.utrNumber.trim()
      ? `UPI UTR / Ref: ${params.utrNumber.trim()}`
      : "UPI UTR / Ref: Will share screenshot",
    params.note.trim() ? `Notes: ${params.note.trim()}` : "",
  ].filter((line, i, arr) => line !== "" || (i > 0 && arr[i - 1] !== ""));

  const phone = MERCHANT.whatsappNumber.replace(/[^\d]/g, "");
  return `https://wa.me/${phone}?text=${encodeURIComponent(lines.join("\n"))}`;
}
