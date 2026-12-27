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
    name: "Front Design (Starter)",
    priceInr: 99,
    turnaround: "Instant self-serve",
    summary: "100% self-serve — pay once & download your clean personalized front design immediately.",
    deliverables: [
      "Instant personalized clean Front Design PNG",
      "Instant pre-filled handoff into /studio (regional + rows)",
      "Commercial use included (ads & listings)",
      "Printable PDF invoice & upgrade (+₹400)",
    ],
  },
  {
    id: "ecommerce-pack",
    name: "Full Launch Pack + Video",
    priceInr: 499,
    turnaround: "Instant self-serve",
    featured: true,
    summary: "Unlock /studio instantly: 4K renders, print dielines (.SVG/.PDF/.DXF), 3D (.GLB/.OBJ) & 2K video.",
    deliverables: [
      "4K (3600×2700) PNG + transparent cutout + 4-angle sheet",
      "1:1 Print Dieline (.SVG, .PDF & .DXF CAD)",
      "3D Models (.GLB & .OBJ) + HTML Embed Snippet",
      "5s 3D Video (720p/1080p/2K · 4 animations · MP4/WebM)",
    ],
  },
  {
    id: "full-design",
    name: "Brand Combo Pack",
    priceInr: 799,
    turnaround: "Instant + 24–48 hrs",
    summary: "Full Launch Pack + custom brand logo design + 3 commercial studio product photos.",
    deliverables: [
      "Everything in ₹499 Full Launch Pack (instant)",
      "Custom Vector Logo (.SVG + .PNG + .PDF, 2 concepts)",
      "3× Commercial Studio Photos (Café, Marble & White)",
      "Direct WhatsApp delivery & commercial license",
    ],
  },
  {
    id: "custom-shape",
    name: "Business / Agency (Monthly)",
    priceInr: 2499,
    turnaround: "Unlimited · Priority",
    summary: "54% cheaper than ₹5,481/mo tools — unlimited exports with full reseller rights.",
    deliverables: [
      "Unlimited 4K PNG, .SVG/.PDF/.DXF dielines & .GLB/.OBJ",
      "Unlimited 720p, 1080p & 2K 3D Videos (MP4/WebM)",
      "Commercial + Reseller license for client projects",
      "Priority WhatsApp support & custom pack requests",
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
