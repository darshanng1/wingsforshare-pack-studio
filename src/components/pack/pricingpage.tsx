import Link from "next/link";
import { ArrowRight, Check, Minus } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { MERCHANT } from "@/lib/pack/services";

const PLANS = [
  {
    id: "front99",
    name: "Front Design",
    price: 99,
    period: "One-time per pack · no subscription",
    blurb: "Entry pack to test your brand with commercial rights included.",
    cta: "Start at ₹99",
    href: "/",
    highlight: false,
    features: [
      "Instant: Personalized clean Front Design PNG (zero waiting)",
      "Instant: Opens pre-filled in /studio with your language & + rows",
      "Commercial use included (ads & listings)",
      "Upgrade to ₹499 Full Pack anytime (+₹400)",
      "Printable PDF payment invoice",
    ],
  },
  {
    id: "full499",
    name: "Full Launch + Video",
    price: 499,
    period: "One-time per pack · no subscription",
    blurb: "Beats ₹1,579/mo tools — print, AR & 360° video exports.",
    cta: "Open 3D Studio",
    href: "/studio",
    highlight: true,
    features: [
      "Instant /studio unlock: front & back 3D views",
      "4K (3600×2700) HD PNG + transparent cutout",
      "5s 3D Video (720p / 1080p / 2K · 5 animations incl. Open & Reveal)",
      "4-angle marketplace proof sheet",
      "1:1 Print Dieline (.SVG, .PDF & AutoCAD .DXF)",
      "3D Models (.GLB & .OBJ) + Interactive .HTML Viewer",
      "Commercial use included + PDF invoice",
    ],
  },
  {
    id: "combo799",
    name: "Brand Combo Pack",
    price: 799,
    period: "One-time per brand · no subscription",
    blurb: "Done-for-you packaging + logo design + studio product photos.",
    cta: "Order Combo (₹799)",
    href: "/",
    highlight: false,
    features: [
      "Instant: Everything in ₹499 Full Launch + Video",
      "Within 48 hrs: Custom Vector Logo (.SVG/.PNG/.PDF, 2 concepts)",
      "Bonus (optional agency): 3× Commercial Studio Photos (Café, Marble & White)",
      "Commercial use included for your whole brand",
      "Direct WhatsApp delivery & support",
    ],
  },
  {
    id: "agency",
    name: "Business / Agency",
    price: 2499,
    period: "Per month · 54% below ₹5,481/mo tools",
    blurb: "For agencies, designers & sellers launching multiple SKUs.",
    cta: "Start Agency Plan",
    href: `https://wa.me/${MERCHANT.whatsappNumber}?text=${encodeURIComponent(
      "Hi WingsForShare, I want to activate the Business / Agency Monthly Plan (₹2,499/month) with unlimited 4K, Dieline .SVG, .GLB, 1080p 360° Video & Commercial/Reseller license."
    )}`,
    highlight: false,
    features: [
      "Unlimited /studio exports across all 15+ shapes",
      "Unlimited 4K PNG, transparent cutout & 4-angle sheets",
      "Unlimited 720p, 1080p & 2K 3D Videos (5 animations · MP4/WebM)",
      "Unlimited 1:1 Dieline (.SVG, .PDF, .DXF) & 3D (.GLB, .OBJ, .HTML)",
      "Full Commercial + Reseller license for client work",
      "Priority WhatsApp support & custom shape requests",
    ],
  },
];

const VS_COMPETITOR: { label: string; competitor: string; ours: string }[] = [
  { label: "Free tryout", competitor: "₹0 (watermarked, not for sales)", ours: "₹0 live 3D preview & sizing (watermarked)" },
  { label: "Entry / watermark removal", competitor: "₹836/mo Lite (2K + 720p video, personal only)", ours: "₹99 one-time (commercial rights included)" },
  { label: "Dielines + 4K + 1080p video", competitor: "₹1,579/mo Pro (personal only)", ours: "₹499 one-time (720p/1080p/2K MP4/WebM, commercial)" },
  { label: "Brand logo + 3 studio photos", competitor: "Not included (extra agency cost)", ours: "₹799 one-time Brand Combo Pack" },
  { label: "Business / Reseller plan", competitor: "₹5,481/mo (8K, 2K video, reseller)", ours: "₹2,499/mo (unlimited 4K, 2K video, reseller — 54% less)" },
  { label: "Billing & seat rules", competitor: "Recurring monthly, per seat, credit caps", ours: "Direct UPI · pay per pack OR flat monthly agency plan" },
];

const COMPARE: { label: string; values: [string, string, string, string] }[] = [
  { label: "Watermark removed", values: ["Yes", "Yes", "Yes", "Yes"] },
  { label: "Commercial use included", values: ["Yes", "Yes", "Yes", "Yes + Reseller"] },
  { label: "Image sharpness", values: ["Clean PNG", "Up to 4K", "Up to 4K", "Unlimited 4K"] },
  { label: "3D Video (MP4 / WebM)", values: ["—", "720p / 1080p / 2K", "720p / 1080p / 2K", "Unlimited 2K"] },
  { label: "1:1 Dieline (.SVG / .PDF / .DXF)", values: ["Upgrade (+₹400)", "Yes (instant)", "Yes (instant)", "Unlimited"] },
  { label: "3D (.GLB / .OBJ) & HTML Embed", values: ["Upgrade (+₹400)", "Yes (instant)", "Yes (instant)", "Unlimited"] },
  { label: "Custom Logo (2 concepts)", values: ["Add-on (+₹499)", "Add-on (+₹499)", "Included", "Add-on / Custom"] },
  { label: "3× Commercial Studio Photos", values: ["—", "—", "Included", "Custom quotes"] },
  { label: "Printable PDF Invoice", values: ["Yes", "Yes", "Yes", "Yes"] },
];

const GLOSSARY = [
  {
    term: "Dieline (.SVG)",
    def: "The flat cut-and-fold technical drawing your printer uses to cut, crease, glue, and assemble the physical box, pouch, or label.",
  },
  {
    term: "2K / 4K Sharpness",
    def: "Image resolution. 2K is fine for websites and WhatsApp catalogs; 4K (3600×2700) is sharp enough for marketplace listings, ads, and print.",
  },
  {
    term: "3D Product Video (MP4 / WebM)",
    def: "5-second animated studio clips (360° Spin, Hero Reveal, Float & Sheen, Zoom Close-Up) in 720p, 1080p, or 2K — auto-exported as .MP4 where supported or .WEBM fallback.",
  },
  {
    term: "Commercial & Reseller License",
    def: "Commercial use lets you sell products and run ads (included from ₹99). Reseller license lets agencies deliver packs to multiple paying clients (included in ₹2,499/mo).",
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
          WingsForShare Pack Studio · Bundles &amp; Pricing
        </p>
        <h1 className="mt-4 max-w-[20ch] font-aero text-[clamp(2.6rem,6.4vw,5rem)] uppercase leading-[0.92]">
          Beats monthly tools on price &amp; rights.
        </h1>
        <p className="mt-4 max-w-[66ch] text-base leading-relaxed text-ink/70">
          Why pay <strong>₹836/mo</strong> (personal only), <strong>₹1,579/mo</strong> (no
          commercial rights), or <strong>₹5,481/mo</strong> just to print and sell? Start at{" "}
          <strong>₹99 one-time</strong>, unlock <strong>4K + Dieline .SVG + .GLB + 360° Video (1080p)</strong>{" "}
          for <strong>₹499</strong>, or go unlimited with our <strong>₹2,499/mo Agency plan</strong>.
          Direct UPI (<strong>{MERCHANT.upiId}</strong>).
        </p>

        <div className="mt-10 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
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
                <div className="mt-5 flex items-baseline gap-1">
                  <span className="font-aero text-5xl leading-none">{inr(plan.price)}</span>
                  {plan.id === "agency" && (
                    <span className="text-xs font-semibold text-ink/60">/month</span>
                  )}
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

              {plan.href.startsWith("http") ? (
                <a
                  href={plan.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-6 inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-ink/15 px-5 text-sm font-semibold transition-colors hover:border-ink/50"
                >
                  {plan.cta} <ArrowRight className="h-3.5 w-3.5" />
                </a>
              ) : (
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
              )}
            </div>
          ))}
        </div>

        {/* Side-by-side vs Running Market Rates */}
        <section className="mt-16">
          <h2 className="font-aero text-[clamp(1.8rem,3.4vw,2.6rem)] uppercase leading-none">
            Compare vs typical market rates
          </h2>
          <p className="mt-2 max-w-[66ch] text-sm text-ink/65">
            Same capabilities — including 360° video exports, print dielines, and commercial
            licensing — priced fairly for Indian brands and agencies.
          </p>
          <div className="mt-5 overflow-x-auto rounded-3xl border border-ink/10 bg-white">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead>
                <tr className="border-b border-ink/10 text-[11px] uppercase tracking-wide text-ink/50">
                  <th className="px-5 py-3 font-semibold">Tier / Feature</th>
                  <th className="px-5 py-3 font-semibold">Typical Subscription Tools</th>
                  <th className="px-5 py-3 font-bold text-ink">WingsForShare Offer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-ink/5">
                {VS_COMPETITOR.map((row) => (
                  <tr key={row.label}>
                    <td className="px-5 py-3 font-medium text-ink">{row.label}</td>
                    <td className="px-5 py-3 text-ink/60">{row.competitor}</td>
                    <td className="px-5 py-3 font-semibold text-emerald-800">{row.ours}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Detailed Matrix */}
        <section className="mt-14">
          <h2 className="font-aero text-[clamp(1.8rem,3.4vw,2.6rem)] uppercase leading-none">
            Full bundle breakdown
          </h2>
          <div className="mt-5 overflow-x-auto rounded-3xl border border-ink/10 bg-white">
            <table className="w-full min-w-[740px] text-left text-sm">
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
                          i === 1 ? "font-semibold text-ink" : "text-ink/70"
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

        {/* Glossary */}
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
          Note: 3D video export runs in-browser (auto .MP4 where supported, .WEBM fallback) at 720p, 1080p, or 2K inside Chrome, Edge, or Safari.
          Direct UPI (<span className="font-mono">{MERCHANT.upiId}</span>) ·{" "}
          {MERCHANT.bank.bankName} A/c {MERCHANT.bank.accountNumber} ·{" "}
          <a href={`mailto:${MERCHANT.email}`} className="underline hover:text-ink">
            {MERCHANT.email}
          </a>{" "}
          · {MERCHANT.phoneDisplay}
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-center text-[11px] text-ink/60">
          <Link href="/privacy" className="underline hover:text-ink">Privacy Policy</Link>
          <Link href="/terms" className="underline hover:text-ink">Terms &amp; License</Link>
          <Link href="/refund" className="underline hover:text-ink">Refund Policy</Link>
        </div>
        <p className="mx-auto mt-2 max-w-2xl text-center text-[10px] text-ink/45">
          Sample barcodes, badges &amp; nutrition text are editable templates. Verify FSSAI, GS1 barcode, MRP &amp; Legal Metrology declarations before commercial printing.
        </p>
      </main>
    </div>
  );
}
