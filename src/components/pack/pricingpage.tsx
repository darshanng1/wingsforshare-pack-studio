import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { MERCHANT } from "@/lib/pack/services";

const PLANS = [
  {
    id: "preview",
    name: "Preview",
    price: 0,
    period: "No account needed",
    blurb: "Browse designs, spin 3D packs & test your mm size free.",
    cta: "Browse Designs",
    href: "/",
    highlight: false,
    features: [
      "Browse all ready commercial designs",
      "Preview 15 pack shapes in live 3D (/studio)",
      "Test custom brand text, logo slot & mm dimensions",
      "Watermarked preview only (non-downloadable)",
      "Not for printing or sales use",
    ],
  },
  {
    id: "front99",
    name: "Front Design",
    price: 99,
    period: "One-time per pack · no subscription",
    blurb: "Start small with a clean front visual & commercial rights.",
    cta: "Start at ₹99",
    href: "/",
    highlight: false,
    features: [
      "Watermark-free sample Front Design PNG (instant)",
      "Personalized brand text version within 24 hrs",
      "Commercial use included (ads, listings & pitch)",
      "Upgrade to ₹499 Full Pack anytime (+₹400)",
      "Printable PDF payment invoice",
    ],
  },
  {
    id: "full499",
    name: "Full Launch Pack",
    price: 499,
    period: "One-time per pack · no subscription",
    blurb: "Print, pitch & launch on Amazon, Blinkit & Shopify.",
    cta: "Open 3D Studio",
    href: "/studio",
    highlight: true,
    features: [
      "Instant /studio unlock: front & back 3D views",
      "4K (3600×2700) HD PNG + transparent cutout",
      "4-angle marketplace proof sheet",
      "1:1 Print-Ready Vector Dieline (.SVG)",
      "Real 3D Model (.GLB) for web & AR",
      "Commercial use included + PDF invoice",
    ],
  },
  {
    id: "combo799",
    name: "Brand Combo Pack",
    price: 799,
    period: "One-time per pack · no subscription",
    blurb: "Done-for-you packaging pack + custom logo + studio photos.",
    cta: "Order Combo (₹799)",
    href: "/",
    highlight: false,
    features: [
      "Instant: Everything in ₹499 Full Launch Pack",
      "Within 48 hrs: Custom Vector Logo (.SVG/.PNG/.PDF, 2 concepts)",
      "Within 24 hrs: 3× Commercial Studio Photos (Café, Marble & White)",
      "Commercial use included for your whole brand",
      "Direct WhatsApp delivery & support",
    ],
  },
];

const VS_SUBSCRIPTIONS: { label: string; monthly: string; ours: string }[] = [
  { label: "Billing model", monthly: "₹836 – ₹5,481 / month recurring", ours: "₹99 – ₹799 one-time per pack" },
  { label: "Commercial use license", monthly: "Only on ₹5,481/mo Business plan", ours: "Included on every paid pack (from ₹99)" },
  { label: "Per-seat charges", monthly: "Each team member pays separately", ours: "No per-seat fees" },
  { label: "Credit limits / expiry", monthly: "Monthly credit caps", ours: "No credits, no expiry" },
  { label: "Print dieline (.SVG)", monthly: "Locked behind ₹1,579/mo Pro+", ours: "Included in ₹499 Full Pack" },
  { label: "4K sharp PNG & .GLB 3D", monthly: "Locked behind ₹1,579/mo Pro+", ours: "Included in ₹499 Full Pack" },
  { label: "Matching pack sets & realism", monthly: "Generic blank templates", ours: "Curated retail-ready sets & studio lighting" },
];

const COMPARE: { label: string; values: [string, string, string, string] }[] = [
  { label: "Live 3D preview & sizing", values: ["Yes", "Yes", "Yes", "Yes"] },
  { label: "Watermark removed", values: ["—", "Yes", "Yes", "Yes"] },
  { label: "Commercial use included", values: ["—", "Yes", "Yes", "Yes"] },
  { label: "Export sharpness", values: ["Preview", "Clean PNG", "Up to 4K", "Up to 4K"] },
  { label: "1:1 Vector Dieline (.SVG)", values: ["—", "Upgrade (+₹400)", "Yes (instant)", "Yes (instant)"] },
  { label: "3D Model (.GLB) & Proof Sheet", values: ["—", "Upgrade (+₹400)", "Yes (instant)", "Yes (instant)"] },
  { label: "Custom Logo Design (2 concepts)", values: ["—", "Add-on (+₹499)", "Add-on (+₹499)", "Included"] },
  { label: "3× Commercial Studio Photos", values: ["—", "—", "—", "Included"] },
  { label: "Printable PDF Invoice", values: ["—", "Yes", "Yes", "Yes"] },
];

const GLOSSARY = [
  {
    term: "Dieline (.SVG)",
    def: "The flat cut-and-fold technical drawing your printer uses to cut, crease, glue, and assemble the physical box, pouch, or label.",
  },
  {
    term: "2K / 4K Sharpness",
    def: "Image resolution. 2K is fine for websites and WhatsApp catalogs; 4K (3600×2700) is built for sharp marketplace listings, ads, and print.",
  },
  {
    term: "Commercial Use",
    def: "Full permission to print packaging, list products on Amazon/Blinkit/Flipkart/Shopify, and run paid ads — included from ₹99 with no Business plan paywall.",
  },
  {
    term: "Pay Per Pack vs Per Seat",
    def: "Subscription tools charge per user every single month even if you launch only one product. With WingsForShare you pay once per pack by direct UPI.",
  },
];

function inr(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export function PricingPage() {
  return (
    <div className="min-h-screen bg-wash text-ink">
      <SiteHeader activePath="/pricing" />

      <main className="mx-auto max-w-[1400px] px-5 py-14 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent-strong">
          WingsForShare Pack Studio · Simple Pay-Per-Pack Pricing
        </p>
        <h1 className="mt-4 max-w-[20ch] font-aero text-[clamp(2.6rem,6.4vw,5rem)] uppercase leading-[0.92]">
          No monthly fees. Start at ₹99.
        </h1>
        <p className="mt-4 max-w-[64ch] text-base leading-relaxed text-ink/70">
          Other packaging platforms lock commercial rights and dielines behind{" "}
          <strong>₹1,579 – ₹5,481/month</strong> subscriptions. We keep it simple for founders:
          pay once per pack via direct MSME UPI (<strong>{MERCHANT.upiId}</strong>), get{" "}
          <strong>commercial rights included on every paid pack</strong>, and upgrade step-by-step
          only when you need more.
        </p>

        <div className="mt-10 grid gap-4 lg:grid-cols-4">
          {PLANS.map((plan) => (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-3xl border p-6 ${
                plan.highlight
                  ? "border-ink bg-ink text-wash shadow-xl"
                  : "border-ink/10 bg-white"
              }`}
            >
              <div>
                {plan.highlight && (
                  <span className="absolute right-5 top-5 rounded-full bg-accent px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-ink">
                    Most Popular
                  </span>
                )}
                <h2 className="font-aero text-2xl uppercase tracking-wide">{plan.name}</h2>
                <p className={`mt-1 text-xs ${plan.highlight ? "text-wash/65" : "text-ink/55"}`}>
                  {plan.blurb}
                </p>
                <div className="mt-5 flex items-baseline gap-1.5">
                  <span className="font-aero text-5xl leading-none">{inr(plan.price)}</span>
                </div>
                <p className={`mt-1 text-[11px] ${plan.highlight ? "text-wash/55" : "text-ink/45"}`}>
                  {plan.period}
                </p>

                <ul className="mt-5 space-y-2 text-[13px]">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <Check
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          plan.highlight ? "text-accent" : "text-accent-strong"
                        }`}
                      />
                      <span className={plan.highlight ? "text-wash/85" : "text-ink/75"}>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                href={plan.href}
                className={`mt-6 inline-flex h-11 items-center justify-center gap-1.5 rounded-full px-5 text-sm font-semibold transition-colors ${
                  plan.highlight
                    ? "bg-accent text-ink hover:bg-wash"
                    : "border border-ink/15 hover:border-ink/50"
                }`}
              >
                {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ))}
        </div>

        {/* Why Pay Per Pack vs Typical Monthly Subscriptions */}
        <section className="mt-16">
          <h2 className="font-aero text-[clamp(1.8rem,3.4vw,2.6rem)] uppercase leading-none">
            Pay-per-pack vs monthly subscriptions
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm text-ink/65">
            Honest comparison against typical international subscription tools priced at
            ₹836/mo (Lite), ₹1,579/mo (Pro), and ₹5,481/mo (Business).
          </p>
          <div className="mt-5 overflow-x-auto rounded-3xl border border-ink/10 bg-white">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-[11px] uppercase tracking-wide text-ink/50">
                  <th className="px-5 py-3 font-semibold">Feature</th>
                  <th className="px-5 py-3 font-semibold">Typical Monthly Plans</th>
                  <th className="px-5 py-3 font-bold text-ink">WingsForShare (One-Time)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {VS_SUBSCRIPTIONS.map((row) => (
                  <tr key={row.label}>
                    <td className="px-5 py-3 font-medium text-ink">{row.label}</td>
                    <td className="px-5 py-3 text-ink/60">{row.monthly}</td>
                    <td className="px-5 py-3 font-semibold text-emerald-800">{row.ours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Detailed Tier Matrix */}
        <section className="mt-14">
          <h2 className="font-aero text-[clamp(1.8rem,3.4vw,2.6rem)] uppercase leading-none">
            Compare packages
          </h2>
          <div className="mt-5 overflow-x-auto rounded-3xl border border-ink/10 bg-white">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-[11px] uppercase tracking-wide text-ink/50">
                  <th className="px-5 py-3 font-semibold">Feature</th>
                  {PLANS.map((p) => (
                    <th key={p.id} className="px-5 py-3 font-semibold">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {COMPARE.map((row) => (
                  <tr key={row.label} className="border-t border-ink/5">
                    <td className="px-5 py-3 font-medium text-ink/80">{row.label}</td>
                    {row.values.map((v, i) => (
                      <td
                        key={`${row.label}-${i}`}
                        className={`px-5 py-3 ${
                          i === 2 ? "font-semibold text-ink" : "text-ink/70"
                        }`}
                      >
                        {v === "—" ? <Minus className="h-4 w-4 text-ink/25" /> : v}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Plain-English Glossary */}
        <section className="mt-14">
          <h2 className="font-aero text-[clamp(1.8rem,3.4vw,2.6rem)] uppercase leading-none">
            Terms explained simply
          </h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {GLOSSARY.map((g) => (
              <div key={g.term} className="rounded-2xl border border-ink/10 bg-white p-5">
                <p className="text-sm font-bold text-ink">{g.term}</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink/65">{g.def}</p>
              </div>
            ))}
          </div>
        </section>

        <p className="mt-10 text-center text-xs text-ink/55">
          Direct MSME UPI (<span className="font-mono">{MERCHANT.upiId}</span>) ·{" "}
          {MERCHANT.bank.bankName} A/c {MERCHANT.bank.accountNumber} ·{" "}
          <a href={`mailto:${MERCHANT.email}`} className="underline hover:text-ink">
            {MERCHANT.email}
          </a>{" "}
          · {MERCHANT.phoneDisplay}
        </p>
      </main>
    </div>
  );
}
